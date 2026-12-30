import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, throwError } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';

interface CacheEntry {
  /** Hot observable shared by every subscriber of this key. */
  stream$: Observable<unknown>;
  expiresAt: number;
}

/** Keeps the map bounded if a caller ever caches a high-cardinality key. */
const MAX_ENTRIES = 100;

/**
 * Small TTL cache for GET responses, so navigating between pages doesn't
 * re-request data that hasn't changed.
 *
 * It solves two distinct problems with one entry:
 *   - de-duplication: two components asking for the same URL in the same tick
 *     share a single in-flight request (shareReplay(1)), instead of both
 *     hitting the network. The dashboard home page and the command palette's
 *     dashboard source both request `history?page=1&limit=6`, which was two
 *     identical round-trips every time the dashboard opened.
 *   - re-use: a response stays warm for its TTL, so going dashboard → tools →
 *     dashboard doesn't refetch.
 *
 * Safety rules this deliberately enforces:
 *   - Caching is **opt-in per call site**, never applied to every GET. Payment,
 *     entitlement and auth responses must stay live.
 *   - Nothing is cached during server-side rendering. An SSR process is shared
 *     by every visitor, so a cache there could serve one user's response to
 *     another. On the server every read is a straight pass-through.
 *   - `clear()` is called on every login and logout, so a cached response can
 *     never outlive the account it was fetched for.
 */
@Injectable({ providedIn: 'root' })
export class HttpCacheService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly entries = new Map<string, CacheEntry>();
  private readonly clearListeners = new Set<() => void>();

  /** Hit/miss counters, surfaced for verification. */
  private hits = 0;
  private misses = 0;

  /**
   * Returns a cached stream for `key`, or subscribes to `factory` and caches
   * the result for `ttlMs`.
   */
  get<T>(key: string, factory: () => Observable<T>, ttlMs: number): Observable<T> {
    if (!this.isBrowser) return factory();

    const existing = this.entries.get(key);
    if (existing && existing.expiresAt > Date.now()) {
      this.hits++;
      return existing.stream$ as Observable<T>;
    }

    this.misses++;
    const stream$ = factory().pipe(
      // A failed request must not be served as a cached success for the rest
      // of the TTL — evict so the next caller retries against the network.
      catchError((err) => {
        this.entries.delete(key);
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    this.prune();
    this.entries.set(key, { stream$, expiresAt: Date.now() + ttlMs });
    return stream$;
  }

  /**
   * Drops every key equal to, or starting with, `keyOrPrefix`. Use after a
   * mutation.
   *
   * This used to `return` as soon as an exact key matched, which made it wrong
   * in the most common case: `GET:admin/users` is a real key (the unfiltered
   * first page), so invalidating after suspending a user deleted that one entry
   * and left `GET:admin/users?page=2&role=support` and `GET:admin/users/<id>`
   * holding pre-mutation responses until their TTL ran out. The admin would fix
   * something, navigate, and watch it appear unfixed.
   *
   * Always sweeping costs one pass over a map capped at MAX_ENTRIES.
   */
  invalidate(keyOrPrefix: string): void {
    for (const key of [...this.entries.keys()]) {
      if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) this.entries.delete(key);
    }
  }

  /** Drops everything. Called on login and logout — never leak across accounts. */
  clear(): void {
    this.entries.clear();
    for (const listener of this.clearListeners) {
      // One bad listener must not stop the rest from clearing. Failing to
      // clear is the dangerous direction here, so swallow and continue.
      try { listener(); } catch { /* ignore */ }
    }
  }

  /**
   * Registers a callback to run whenever the cache is cleared, i.e. on every
   * login and logout.
   *
   * This exists for state that is account-scoped but lives outside this map —
   * `AdminPermissionService` holds a `loaded` flag and a permission Set that
   * must not survive a change of account. Those services register here rather
   * than `AuthService` importing them, deliberately: `AuthService` is in the
   * initial bundle, so importing the admin services from it would pull the
   * whole admin data layer into the main chunk for every anonymous visitor.
   *
   * Registration happens when the dependent service is first constructed, which
   * for admin state is when the lazy admin route loads — the only time it has
   * anything to forget.
   */
  onClear(listener: () => void): void {
    this.clearListeners.add(listener);
  }

  /** Cache effectiveness, for before/after measurement. */
  stats(): { hits: number; misses: number; size: number; hitRate: number } {
    const total = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      size: this.entries.size,
      hitRate: total ? +(this.hits / total).toFixed(3) : 0,
    };
  }

  /** Evicts expired entries, then the oldest ones if still over the cap. */
  private prune(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    while (this.entries.size >= MAX_ENTRIES) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}
