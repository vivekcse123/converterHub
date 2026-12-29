import {
  Directive, ElementRef, HostListener, computed, inject, input,
} from '@angular/core';
import { DOCUMENT, Location } from '@angular/common';

/**
 * Makes an in-page link inside a portfolio template actually go to its section.
 *
 * ## The bug this exists to fix
 *
 * `index.html` carries `<base href="/">`, and per the HTML spec a fragment-only
 * URL resolves against the *document base URL*, not the current document URL.
 * So `<a href="#sec-projects-x1">` on `/p/alex` resolves to `https://host/#sec-…`
 * — the ApnaConverter homepage. Every nav item, footer section link, hero CTA
 * and "#top" wordmark in all five templates was a link to the homepage.
 * Measured, not inferred: clicking a nav item on /portfolio/templates/creative
 * landed on `/#demo-about` with a scroll delta of 0 and the document torn down.
 *
 * Prefixing the href with the current path would fix the resolution but nothing
 * else, and it breaks the two framed contexts outright: the editor's live
 * preview and the public `/portfolio/templates/:id` page both render a template
 * inside a scrollable element at a fixed device width, where a document-level
 * scroll moves nothing visible and a path-absolute href navigates the whole
 * editor away. So the click is intercepted instead.
 *
 * ## What it does
 *
 * - Renders a **path-absolute href**, so copy-link, middle-click and
 *   open-in-new-tab produce a URL that lands on the right page rather than the
 *   homepage, and so the markup degrades correctly without JS.
 * - On a plain left click, **prevents the default and scrolls**, honouring
 *   modified clicks (⌘/ctrl/shift/alt, middle button) so "open in new tab"
 *   still works.
 * - Resolves the target **within the theme root**, never `document`. The
 *   template gallery mounts up to five complete template renders on one page,
 *   so a document-wide lookup can resolve to a section inside a different
 *   template's thumbnail.
 * - Scrolls the **nearest scrollable ancestor** — the preview frame when framed,
 *   the window when not.
 * - Offsets by the **measured** sticky nav height. The nav is 64px today but is
 *   not rendered at all when `theme.navStyle === 'hidden'`, so a hardcoded
 *   offset would leave a gap at the top of every section on those portfolios.
 * - Moves focus to the target so keyboard and screen-reader users land there
 *   too, not just the viewport.
 * - Updates the hash with `replaceState`, which fires neither `hashchange` nor
 *   `popstate` and so cannot trigger an Angular Router navigation. (Angular's
 *   `PlatformLocation` subscribes to both, which is the other half of why bare
 *   fragment anchors were re-running navigation here.)
 *
 * Non-fragment values pass straight through as an ordinary href, so a single
 * binding handles a hero CTA whose URL may be either a section or an external
 * site.
 */
@Directive({
  selector: 'a[pfAnchor]',
  standalone: true,
  host: {
    '[attr.href]': 'href()',
    '[attr.data-pf-anchor]': 'isFragment() ? "" : null',
  },
})
export class PortfolioAnchorDirective {
  /** The resolved destination: `#section-id` for in-page, or any URL. */
  readonly pfAnchor = input<string>('');

  private readonly el = inject<ElementRef<HTMLAnchorElement>>(ElementRef);
  private readonly location = inject(Location);
  private readonly doc = inject(DOCUMENT);

  readonly isFragment = computed(() => {
    const v = this.pfAnchor();
    return v.startsWith('#') && v.length > 1;
  });

  /**
   * `Location.path()` rather than `location.pathname` so this is correct under
   * SSR/prerender, where there is no `window`. Query string is preserved and
   * any existing fragment dropped before the new one is appended.
   */
  readonly href = computed(() => {
    const v = this.pfAnchor();
    if (!v) return null;
    if (!this.isFragment()) return v;
    return `${this.location.path().split('#')[0]}${v}`;
  });

  @HostListener('click', ['$event'])
  onClick(event: MouseEvent): void {
    if (!this.isFragment()) return;
    // Let the browser handle anything that means "open elsewhere".
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const id = this.pfAnchor().slice(1);
    const target = this.findTarget(id);
    // No target: leave the click alone rather than swallowing it silently.
    if (!target) return;

    event.preventDefault();
    this.scrollTo(target);
    this.focus(target);

    // Reflect the section in the URL without waking the router. Only safe on
    // the real page — in a framed preview the host route is not this portfolio.
    if (!this.scrollParent(target) && typeof history !== 'undefined') {
      try {
        history.replaceState(history.state, '', this.href()!);
      } catch { /* cross-origin or sandboxed; the scroll already happened */ }
    }
  }

  /** Scoped to this template's root so sibling renders can't be matched. */
  private findTarget(id: string): HTMLElement | null {
    const root = this.el.nativeElement.closest('[data-pf-root]') as ParentNode | null;
    const sel = `[id="${CSS.escape(id)}"]`;
    return (root?.querySelector(sel) as HTMLElement | null)
      ?? (this.doc.getElementById(id) as HTMLElement | null);
  }

  /**
   * The nearest ancestor that actually scrolls. `overflow: hidden` is excluded
   * deliberately — the preview card uses it for corner clipping and does not
   * scroll; its scrolling parent is the stage above it.
   */
  private scrollParent(el: HTMLElement): HTMLElement | null {
    let node = el.parentElement;
    while (node && node !== this.doc.body && node !== this.doc.documentElement) {
      const { overflowY } = getComputedStyle(node);
      if (/(auto|scroll|overlay)/.test(overflowY) && node.scrollHeight > node.clientHeight + 1) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  }

  /** Height of the sticky nav above the target, or 0 when it isn't rendered. */
  private navOffset(): number {
    const root = this.el.nativeElement.closest('[data-pf-root]');
    const nav = root?.querySelector('[data-pf-nav]') as HTMLElement | null;
    if (!nav) return 0;
    const { position } = getComputedStyle(nav);
    if (position !== 'sticky' && position !== 'fixed') return 0;
    return nav.getBoundingClientRect().height;
  }

  private scrollTo(target: HTMLElement): void {
    const reduced = typeof matchMedia === 'function'
      && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    const offset = this.navOffset() + 8;
    const container = this.scrollParent(target);

    if (container) {
      const delta = target.getBoundingClientRect().top - container.getBoundingClientRect().top;
      const top = container.scrollTop + delta - offset;
      container.scrollTo({ top: Math.max(0, top), behavior });
      return;
    }

    const top = target.getBoundingClientRect().top + this.scrollY() - offset;
    (this.doc.defaultView ?? window).scrollTo({ top: Math.max(0, top), behavior });
  }

  private scrollY(): number {
    const win = this.doc.defaultView;
    return win ? win.scrollY : (this.doc.documentElement?.scrollTop ?? 0);
  }

  /**
   * Keyboard parity: a native fragment jump moves focus as well as the
   * viewport, so a keyboard user's next Tab continues from the new section.
   * `preventScroll` keeps focus from fighting the smooth scroll, and the
   * tabindex is only added when the target isn't already focusable.
   */
  private focus(target: HTMLElement): void {
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  }
}
