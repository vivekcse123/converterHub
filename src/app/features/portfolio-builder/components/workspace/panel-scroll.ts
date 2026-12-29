import { Directive, ElementRef, inject, input, OnDestroy, AfterViewInit } from '@angular/core';

/**
 * Shared scrolling primitives for the editor workspace panels.
 *
 * ── The bug this exists to prevent coming back ─────────────────────────────
 *
 * Every panel is a component, and a component's host element is `display:
 * block` with `height: auto` unless told otherwise. That matters because the
 * panels used to be built as:
 *
 *     <div class="flex-1 min-h-0">        <- definite height, correct
 *       <app-section-list>                <- display:block, height:AUTO  ← break
 *         <div class="h-full min-h-0">    <- 100% of auto = indeterminate
 *           <div class="overflow-y-auto"> <- never constrained, never scrolls
 *
 * `height: 100%` against an auto-height parent does not resolve, so the inner
 * box collapsed to content height and the panel grew instead of scrolling —
 * 840px of the section list was unreachable at 1366x768. The centre preview
 * was the only panel that worked, and the only one whose host carried a
 * height.
 *
 * The fix is structural, not a sprinkle of `overflow-y: auto`: every panel
 * host is itself a flex column that participates in its parent's flex sizing
 * (`PANEL_HOST`), so height flows down the chain by flex rather than by
 * percentage. Percentages are avoided entirely — they are what broke.
 *
 * Any new panel must use `PANEL_HOST` on its host and `PANEL_SCROLL` on its
 * one scrolling region, and must sit inside a flex-column parent.
 */

/**
 * Host classes for a workspace panel.
 *
 * `flex-1 min-h-0` makes the host a flex item that fills its parent and is
 * allowed to be smaller than its content — `min-h-0` is required because a
 * flex item's default `min-height: auto` refuses to shrink below content size,
 * which silently defeats every overflow rule further in.
 */
export const PANEL_HOST = 'flex flex-col flex-1 min-h-0';

/**
 * The one scrolling region inside a panel.
 *
 * `overscroll-contain` stops a scroll that reaches this panel's end from
 * chaining into the preview or the page behind it, which is what made the
 * wrong panel move when a user flicked over a control.
 */
export const PANEL_SCROLL = 'flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll';

/** A panel's non-scrolling header. Kept out of the scroll region so it stays put. */
export const PANEL_HEADER = 'shrink-0';

/**
 * Scrollbar styling plus the expand animation, shared by every panel.
 *
 * Exported as a string and spread into each component's `styles` so the rules
 * stay component-scoped — the editor must not restyle scrollbars for the rest
 * of the application.
 */
export const PANEL_STYLES = `
  /* A thin, low-contrast scrollbar that only asserts itself on hover. Firefox
     gets the standard properties; WebKit needs the pseudo-elements. */
  .pf-scroll {
    scrollbar-width: thin;
    scrollbar-color: rgba(100, 116, 139, 0.35) transparent;
  }
  .pf-scroll::-webkit-scrollbar { width: 10px; height: 10px; }
  .pf-scroll::-webkit-scrollbar-track { background: transparent; }
  .pf-scroll::-webkit-scrollbar-thumb {
    background-color: rgba(100, 116, 139, 0.3);
    border-radius: 999px;
    /* Transparent border + background-clip keeps the visible thumb narrow
       while leaving a comfortable grab target. */
    border: 3px solid transparent;
    background-clip: content-box;
  }
  .pf-scroll:hover::-webkit-scrollbar-thumb { background-color: rgba(100, 116, 139, 0.55); }
  .pf-scroll::-webkit-scrollbar-thumb:active { background-color: rgba(100, 116, 139, 0.75); }
  :host-context(.dark) .pf-scroll {
    scrollbar-color: rgba(148, 163, 184, 0.35) transparent;
  }
  :host-context(.dark) .pf-scroll::-webkit-scrollbar-thumb { background-color: rgba(148, 163, 184, 0.28); }
  :host-context(.dark) .pf-scroll:hover::-webkit-scrollbar-thumb { background-color: rgba(148, 163, 184, 0.5); }

  /* Expanded content reveals rather than appearing. grid-template-rows is used
     instead of max-height so the animation is exact at any content size. */
  @keyframes pf-reveal {
    from { grid-template-rows: 0fr; opacity: 0; }
    to   { grid-template-rows: 1fr; opacity: 1; }
  }
  .pf-reveal {
    display: grid;
    grid-template-rows: 1fr;
    animation: pf-reveal 180ms cubic-bezier(0.2, 0, 0, 1);
  }
  .pf-reveal > * { min-height: 0; overflow: hidden; }

  @media (prefers-reduced-motion: reduce) {
    .pf-reveal { animation: none; }
  }
`;

/**
 * Remembers a scroll region's position across destroy/recreate.
 *
 * The left pane swaps whole components when the Content/Settings tabs change
 * and when a section is opened, so the DOM is destroyed and the scroll
 * position would otherwise reset to the top every time — losing a user's place
 * in a long section list on every round trip.
 *
 * Positions are held in a module-level map rather than storage: they are
 * per-visit UI state, and persisting them would restore a stale offset against
 * content that has since changed length.
 */
const SCROLL_POSITIONS = new Map<string, number>();

@Directive({
  selector: '[pfScrollMemory]',
  standalone: true,
})
export class PanelScrollMemoryDirective implements AfterViewInit, OnDestroy {
  /** Identifies the region. Distinct keys keep separate positions. */
  readonly pfScrollMemory = input.required<string>();

  private readonly el = inject(ElementRef<HTMLElement>);
  private onScroll?: () => void;

  ngAfterViewInit(): void {
    const node = this.el.nativeElement;

    // Record as the user scrolls rather than at teardown. Reading scrollTop in
    // ngOnDestroy returns 0, because by then Angular has already detached the
    // node from the document and a detached element reports no scroll offset —
    // which is why saving on destroy silently never worked.
    this.onScroll = () => SCROLL_POSITIONS.set(this.pfScrollMemory(), node.scrollTop);
    node.addEventListener('scroll', this.onScroll, { passive: true });

    const saved = SCROLL_POSITIONS.get(this.pfScrollMemory());
    if (!saved) return;

    // Two attempts on purpose. At the first frame the list is in the DOM but
    // images and web fonts have not settled, so scrollHeight can still be
    // short and the assignment clamps to a smaller offset than intended. The
    // retry re-applies once the content has its real height.
    const apply = () => {
      const max = Math.max(0, node.scrollHeight - node.clientHeight);
      if (max <= 0) return false;
      node.scrollTop = Math.min(saved, max);
      return true;
    };
    requestAnimationFrame(() => {
      if (!apply()) setTimeout(apply, 120);
    });
  }

  ngOnDestroy(): void {
    if (this.onScroll) this.el.nativeElement.removeEventListener('scroll', this.onScroll);
  }
}
