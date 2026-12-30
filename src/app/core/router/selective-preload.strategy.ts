import { Injectable, inject, PLATFORM_ID, NgZone } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, of, Subject, from } from 'rxjs';
import { concatMap } from 'rxjs/operators';

/**
 * Preloads lazy route chunks in the background so navigation feels instant,
 * without letting that background work compete with the page the user is
 * actually looking at.
 *
 * This used to preload *every* lazy route (opting out via `noPreload`). With
 * ~60 lazy routes that meant a landing-page visitor fetched 132 JS chunks —
 * including pdfmake (1.5 MB), its font VFS (835 kB) and the ONNX runtime used
 * by the background remover — none of which the landing page can use. Measured
 * on production that put time-to-interactive at 18.1 s on mobile.
 *
 * So the policy is inverted: preloading is strictly opt-in via
 * `data: { preload: true }`, reserved for the handful of routes a visitor
 * genuinely tends to open next. Heavy editors (resume/portfolio/biodata
 * builders, PDF and image editors, background remover) are deliberately not
 * preloaded — they are entered deliberately, so paying their cost up front on
 * every visit is a bad trade. The router still fetches them on navigation.
 *
 * Three further guards keep the remaining work out of the critical path:
 *   - nothing is preloaded during server-side rendering;
 *   - preloading waits for the browser to go idle, so it can never contend
 *     with the initial route's own requests;
 *   - chunks load one at a time, and not at all on a metered or slow
 *     connection (Save-Data, or 2g/3g).
 */
@Injectable({ providedIn: 'root' })
export class SelectivePreloadingStrategy implements PreloadingStrategy {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly zone = inject(NgZone);

  /** Serialises preloads so two chunks never compete for bandwidth. */
  private readonly queue = new Subject<() => Observable<unknown>>();

  constructor() {
    if (!this.isBrowser) return;
    // Run outside Angular: these loads must never schedule change detection.
    this.zone.runOutsideAngular(() => {
      this.queue
        .pipe(concatMap((load) => from(this.whenIdle()).pipe(concatMap(() => load()))))
        .subscribe({ error: () => {/* a failed preload is not a user-visible error */} });
    });
  }

  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    if (!this.isBrowser) return of(null);
    if (route.data?.['preload'] !== true) return of(null);
    if (this.isConnectionConstrained()) return of(null);
    if (this.isStandalonePage()) return of(null);

    this.queue.next(load);
    // Resolve immediately: the actual load is handled by the serialised queue
    // above, so the router never waits on it.
    return of(null);
  }

  /**
   * Browsers without requestIdleCallback (Safari < 16.4) fall back to a timer,
   * which still gets the work off the critical path.
   */
  private whenIdle(): Promise<void> {
    return new Promise((resolve) => {
      const ric = (globalThis as any).requestIdleCallback;
      if (typeof ric === 'function') ric(() => resolve(), { timeout: 3000 });
      else setTimeout(resolve, 1500);
    });
  }

  /**
   * Pages that are somebody's website rather than part of this site.
   *
   * A visitor on `/p/<username>` has followed a link to a personal portfolio.
   * They are not browsing ApnaConverter, and the route renders with
   * `hideShell: true`, so there is no header, nav or footer from which the
   * preloaded routes could even be reached. Measured on a published portfolio,
   * preloading was fetching 50 lazy chunks for tools, pricing, resume templates
   * and login — none of them reachable, all of them competing with the one
   * request that page actually needs.
   *
   * Full-screen template previews are the same case: chrome-less, single
   * purpose, entered to look at one thing.
   *
   * Matched on the path rather than on route data because `preload()` is
   * called per candidate route and is not told which route is currently
   * active. Keep this in step with the `hideShell` routes in
   * `app.routes.ts` and `portfolio-builder.routes.ts`.
   */
  private isStandalonePage(): boolean {
    const path = globalThis.location?.pathname ?? '';
    return path.startsWith('/p/') || /^\/portfolio\/templates\/[^/]+/.test(path);
  }

  /** Never spend a metered or slow connection's bandwidth on speculative chunks. */
  private isConnectionConstrained(): boolean {
    const conn = (navigator as any)?.connection;
    if (!conn) return false;
    if (conn.saveData === true) return true;
    return /(^|-)(2g|slow-2g|3g)$/.test(String(conn.effectiveType || ''));
  }
}
