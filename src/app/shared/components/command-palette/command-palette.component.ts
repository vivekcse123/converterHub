import {
  Component, ChangeDetectionStrategy, ElementRef, HostListener, PLATFORM_ID,
  ViewChild, computed, effect, inject, signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommandHit, CommandItem, CommandPaletteService } from '../../../core/services/command-palette.service';
import { IconComponent } from '../icon/icon.component';

interface Segment { text: string; hit: boolean }

interface RowVm {
  item: CommandItem;
  labelSegments: Segment[];
  descSegments: Segment[];
  pinned: boolean;
  pinnable: boolean;
  needsUpgrade: boolean;
}

interface SectionVm { name: string; rows: RowVm[] }

/**
 * Cmd/Ctrl+K command palette, shared verbatim by the customer dashboard
 * shell and the admin shell — there is one implementation on purpose, and
 * `CommandPaletteService` decides which commands a given user may see.
 *
 * ── Why the markup and CSS look the way they do ───────────────────────
 * The panel used to be a CHILD of the scrim, and the scrim carried
 * `backdrop-blur-sm`. `backdrop-filter` promotes its element to a
 * composited layer and makes it a backdrop root, so the panel's whole
 * subtree was rasterised into that layer instead of straight into the
 * page, and every glyph in the dialog came out soft. Tailwind's
 * `animate-fade-in` made it worse: its fill-mode is `both`, so the
 * opacity animation never stopped applying and the panel kept a
 * composited layer forever, not just during the 400ms.
 *
 * Three rules hold here and should not be reverted:
 *   1. the scrim and the panel are SIBLINGS — no ancestor of the panel
 *      has `filter`, `backdrop-filter` or `opacity`;
 *   2. the entrance animation runs with no fill-mode, so once it
 *      finishes the element is animation-free again and the layer is
 *      released. Its keyframes carry the centring translate, or the
 *      animation would fling the panel into the corner for 140ms;
 *   3. the panel is `position: fixed` and centred on the VIEWPORT, not
 *      laid out inside the frame div. It therefore cannot be dragged
 *      off-centre by the dashboard's scroll position or by padding on
 *      an ancestor.
 *
 * Widths are expressed as `calc(100vw - Npx)` rather than `Nvw` on the
 * small breakpoints so the panel width stays an integer: `90vw` at 768px
 * is 691.2px, which centres on a half-pixel and re-softens the text the
 * rules above exist to keep sharp.
 * ──────────────────────────────────────────────────────────────────────
 */
@Component({
  selector: 'app-command-palette',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [`
    /* Both animations are declared without a fill-mode. Tailwind's
       animate-* utilities all end in "both", which would leave a filling
       animation — and therefore a composited layer — on the element for
       as long as the palette is open. These release. */
    @keyframes cmdk-scrim-in { from { opacity: 0 } }
    @keyframes cmdk-panel-in {
      from { opacity: 0; transform: translate(-50%, -50%) scale(0.985) }
      to   { opacity: 1; transform: translate(-50%, -50%) scale(1) }
    }

    /* Positioning frame only: no background, no filter, no opacity, so it
       never becomes a paint layer that the panel would be trapped inside,
       and no transform, so the fixed panel stays viewport-relative. */
    .cmdk-root { position: fixed; inset: 0; z-index: 9999; }

    .cmdk-scrim {
      position: absolute; inset: 0; z-index: 0;
      background: rgb(8 14 28 / 0.45);
      animation: cmdk-scrim-in 120ms ease-out;
    }
    :host-context(.dark) .cmdk-scrim { background: rgb(4 8 18 / 0.66); }

    .cmdk-panel {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      z-index: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      /* Mobile: ~94vw, kept integral. */
      width: calc(100vw - 24px);
      max-height: min(78vh, calc(100vh - 32px));
      animation: cmdk-panel-in 140ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    /* The dynamic viewport unit tracks the collapsing mobile browser bar,
       and the safe-area insets keep the panel clear of a notch or a home
       indicator once the panel is tall enough to reach them. */
    @supports (height: 100dvh) {
      .cmdk-panel {
        max-height: min(
          78dvh,
          calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))
        );
      }
    }

    /* Snapped to an even number of pixels so the centring translate lands
       on a whole pixel: 78vh of an 844px-tall phone is 658.32px, which
       centres at y=92.84 and renders every glyph half a pixel off the
       device grid. Widths are already integral by construction (see the
       class comment); this is the same trick for the other axis. */
    @supports (max-height: round(down, 10px, 2px)) {
      .cmdk-panel { max-height: round(down, min(78vh, calc(100vh - 32px)), 2px); }
    }
    @supports (max-height: round(down, 10dvh, 2px)) {
      .cmdk-panel {
        max-height: round(down, min(
          78dvh,
          calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px))
        ), 2px);
      }
    }

    /* Tablet ≈ 90vw. */
    @media (min-width: 640px)  { .cmdk-panel { width: calc(100vw - 76px); } }
    /* Laptop. */
    @media (min-width: 1024px) { .cmdk-panel { width: 800px; } }
    /* Large desktop. */
    @media (min-width: 1280px) { .cmdk-panel { width: 900px; } }

    @media (prefers-reduced-motion: reduce) {
      .cmdk-scrim { animation: none }
      .cmdk-panel { animation: none }
    }

    /* ── Rows ──────────────────────────────────────────────────────── */
    .cmdk-row {
      display: flex; align-items: center; gap: 0.75rem; width: 100%;
      padding: 0.5rem 0.625rem;
      border-radius: var(--radius-md);
      cursor: pointer;
      scroll-margin: 0.5rem;
    }
    .cmdk-row-active { background: rgb(var(--color-primary-50)); }
    :host-context(.dark) .cmdk-row-active { background: rgb(var(--color-primary-900) / 0.45); }

    /* One tile size for every icon, whatever the command — a palette with
       mixed icon weights reads as a list of unrelated things. */
    .cmdk-tile {
      display: inline-flex; align-items: center; justify-content: center;
      width: 2rem; height: 2rem; flex-shrink: 0;
      border-radius: var(--radius-sm);
      background: rgb(var(--color-bg-sunken));
      color: rgb(var(--color-text-muted));
      border: 1px solid rgb(var(--color-border-subtle));
    }
    .cmdk-row-active .cmdk-tile {
      background: rgb(var(--color-primary-600));
      border-color: rgb(var(--color-primary-700));
      color: #fff;
    }
    :host-context(.dark) .cmdk-tile { border-color: rgb(var(--color-border-default)); }

    .cmdk-label {
      display: block; font-size: 0.875rem; font-weight: 500; line-height: 1.3;
      color: rgb(var(--color-text-primary));
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .cmdk-row-active .cmdk-label { color: rgb(var(--color-primary-700)); }
    :host-context(.dark) .cmdk-row-active .cmdk-label { color: rgb(var(--color-primary-200)); }

    .cmdk-desc {
      display: block; margin-top: 0.0625rem;
      font-size: 0.75rem; line-height: 1.35;
      color: rgb(var(--color-text-muted));
      overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }

    /* Matched characters. A weight change alone is invisible on a muted
       description, so the highlight also tints. */
    .cmdk-mark {
      background: none; font-weight: 700;
      color: rgb(var(--color-primary-700));
    }
    :host-context(.dark) .cmdk-mark { color: rgb(var(--color-primary-300)); }
    .cmdk-desc .cmdk-mark { font-weight: 600; }

    .cmdk-tag {
      flex-shrink: 0; padding: 0.0625rem 0.375rem;
      border-radius: var(--radius-sm);
      border: 1px solid rgb(var(--color-border-default));
      background: rgb(var(--color-bg-sunken));
      font-size: 0.625rem; font-weight: 600; letter-spacing: 0.02em;
      color: rgb(var(--color-text-muted));
      text-transform: uppercase;
    }
    .cmdk-tag-pro {
      border-color: rgb(var(--color-primary-200));
      background: rgb(var(--color-primary-50));
      color: rgb(var(--color-primary-700));
    }
    :host-context(.dark) .cmdk-tag-pro {
      border-color: rgb(var(--color-primary-800));
      background: rgb(var(--color-primary-950));
      color: rgb(var(--color-primary-300));
    }

    .cmdk-pin {
      flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
      width: 1.5rem; height: 1.5rem; border-radius: var(--radius-sm);
      color: rgb(var(--color-text-muted));
      opacity: 0;
      cursor: pointer;
    }
    .cmdk-pin:hover { background: rgb(var(--color-bg-sunken)); color: rgb(var(--color-text-primary)); }
    .cmdk-pin:focus-visible { outline: none; box-shadow: var(--ring-focus); opacity: 1; }
    .cmdk-row:hover .cmdk-pin,
    .cmdk-row-active .cmdk-pin,
    .cmdk-pin-on { opacity: 1; }
    .cmdk-pin-on { color: rgb(var(--color-primary-600)); }
    :host-context(.dark) .cmdk-pin-on { color: rgb(var(--color-primary-400)); }

    .cmdk-enter { flex-shrink: 0; visibility: hidden; }
    .cmdk-row-active .cmdk-enter { visibility: visible; }
  `],
  template: `
    @if (palette.isOpen()) {
      <div class="cmdk-root">

        <!-- Layer 1 — scrim. A sibling of the panel, so dimming it can never
             reach the panel's pixels. Dim only: a blur here would smear the
             whole dashboard for no readability gain. -->
        <div class="cmdk-scrim" (click)="palette.close()" aria-hidden="true"></div>

        <!-- Layer 2 — panel. Opaque surface, fixed to the viewport centre. -->
        <div
          #panelEl
          class="cmdk-panel rounded-[var(--radius-xl)] bg-white dark:bg-elevated
                 border border-border dark:border-navy-700
                 shadow-[0_8px_16px_-6px_rgba(15,23,42,0.16),0_28px_56px_-12px_rgba(15,23,42,0.30)]
                 dark:shadow-[0_8px_16px_-6px_rgba(0,0,0,0.5),0_28px_56px_-12px_rgba(0,0,0,0.70)]"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="palette.scope() === 'admin' ? 'Admin command menu' : 'Command menu'"
          (click)="$event.stopPropagation()"
          (keydown)="onKeydown($event)"
        >
          <!-- Search row — fixed; only the list between it and the footer scrolls. -->
          <div class="flex items-center gap-3 px-4 shrink-0 border-b border-border dark:border-navy-700">
            <app-icon name="search" [size]="18" class="text-content-muted shrink-0" />
            <input
              #inputEl
              type="text"
              class="w-full bg-transparent border-0 py-4 text-[0.9375rem] leading-6 text-content-primary
                     placeholder-content-muted focus:outline-none focus:ring-0"
              [placeholder]="placeholder()"
              [value]="palette.query()"
              (input)="onInput($event)"
              role="combobox"
              aria-controls="cmdk-list"
              aria-expanded="true"
              [attr.aria-activedescendant]="activeId() ? 'cmdk-' + activeId() : null"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="off"
              spellcheck="false"
            />
            @if (palette.query()) {
              <button
                type="button"
                class="shrink-0 text-content-muted hover:text-content-primary p-1 rounded-[var(--radius-sm)]"
                (click)="clearQuery()"
                aria-label="Clear search"
              >
                <app-icon name="close" [size]="15" />
              </button>
            }
            <span class="dash-kbd shrink-0">Esc</span>
          </div>

          <!-- Results. flex-1 + min-h-0 lets this scroll INSIDE the panel, so a
               row is never sliced in half by the footer the way max-h-80 did. -->
          <div
            #listEl
            id="cmdk-list"
            role="listbox"
            aria-label="Results"
            class="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 py-1.5"
          >
            @if (sections().length === 0) {
              <div class="flex flex-col items-center gap-1.5 py-14 px-6 text-center">
                <span class="cmdk-tile !w-10 !h-10 mb-1"><app-icon name="search" [size]="18" /></span>
                <p class="text-sm font-semibold text-content-primary">
                  No results for &ldquo;{{ palette.query() }}&rdquo;
                </p>
                <p class="text-xs text-content-muted max-w-xs">
                  Try a page name, a tool name, or a file format such as
                  &ldquo;docx&rdquo;, &ldquo;heic&rdquo; or &ldquo;epub&rdquo;.
                </p>
              </div>
            }

            @for (section of sections(); track section.name) {
              <p class="dash-nav-group-label !pt-3 !pb-1 first:!pt-1.5">{{ section.name }}</p>
              @for (row of section.rows; track row.item.id) {
                <div
                  [id]="'cmdk-' + row.item.id"
                  data-cmd-item
                  role="option"
                  [attr.aria-selected]="activeId() === row.item.id"
                  [class]="'cmdk-row' + (activeId() === row.item.id ? ' cmdk-row-active' : '')"
                  (mouseenter)="activeId.set(row.item.id)"
                  (click)="select(row.item)"
                >
                  <span class="cmdk-tile"><app-icon [name]="row.item.icon" [size]="16" /></span>

                  <span class="min-w-0 flex-1">
                    <!-- Deliberately on one line, and one <span> per segment
                         rather than @if/@else: Angular collapses the newline
                         and indentation between two template blocks into a
                         real space, which split "PDFs" into "PDF s" in the
                         middle of a highlighted match. -->
                    <span class="cmdk-label">@for (seg of row.labelSegments; track $index) {<span [class]="seg.hit ? 'cmdk-mark' : ''">{{ seg.text }}</span>}</span>
                    @if (row.descSegments.length) {
                      <span class="cmdk-desc">@for (seg of row.descSegments; track $index) {<span [class]="seg.hit ? 'cmdk-mark' : ''">{{ seg.text }}</span>}</span>
                    }
                  </span>

                  @if (row.needsUpgrade) {
                    <span class="cmdk-tag cmdk-tag-pro">Pro</span>
                  } @else if (row.item.meta) {
                    <span class="cmdk-tag hidden sm:inline-block">{{ row.item.meta }}</span>
                  }

                  @if (row.pinnable) {
                    <button
                      type="button"
                      [class]="'cmdk-pin' + (row.pinned ? ' cmdk-pin-on' : '')"
                      (click)="togglePin($event, row.item.id)"
                      [attr.aria-label]="(row.pinned ? 'Unpin ' : 'Pin ') + row.item.label"
                      [attr.aria-pressed]="row.pinned"
                    >
                      <app-icon name="star" [size]="14" />
                    </button>
                  }

                  <app-icon name="corner-down-left" [size]="14" class="cmdk-enter text-content-muted" />
                </div>
              }
            }
          </div>

          <!-- Hint rail — fixed, like the search row. -->
          <div class="flex items-center gap-4 px-4 py-2.5 shrink-0
                      border-t border-border dark:border-navy-700 bg-sunken
                      text-[0.6875rem] font-medium text-content-muted">
            <span class="inline-flex items-center gap-1.5">
              <span class="dash-kbd">&#8593;</span><span class="dash-kbd">&#8595;</span> navigate
            </span>
            <span class="inline-flex items-center gap-1.5"><span class="dash-kbd">&#8629;</span> open</span>
            <span class="hidden sm:inline-flex items-center gap-1.5">
              <span class="dash-kbd">&#8984;</span><span class="dash-kbd">P</span> pin
            </span>
            <span class="ml-auto inline-flex items-center gap-1.5">
              <span class="dash-kbd">Esc</span> close
            </span>
          </div>
        </div>
      </div>
    }
  `,
})
export class CommandPaletteComponent {
  readonly palette = inject(CommandPaletteService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly activeId = signal<string | null>(null);

  @ViewChild('inputEl') private inputEl?: ElementRef<HTMLInputElement>;
  @ViewChild('listEl') private listEl?: ElementRef<HTMLElement>;

  /** What had focus before the palette opened, so Escape can hand it back. */
  private previouslyFocused: HTMLElement | null = null;

  readonly placeholder = computed(() =>
    this.palette.scope() === 'admin'
      ? 'Search admin pages, users, conversions…'
      : 'Search pages, tools and actions…');

  /**
   * Highlight segments are cut once per results change rather than on every
   * change-detection pass — with 38 tools in the pool, doing it in the
   * template would re-slice a few hundred strings per keystroke.
   */
  readonly sections = computed<SectionVm[]>(() =>
    this.palette.sections().map((section) => ({
      name: section.name,
      rows: section.hits.map((hit) => this.toRow(hit)),
    })));

  private toRow(hit: CommandHit): RowVm {
    return {
      item: hit.item,
      labelSegments: segment(hit.item.label, hit.labelRanges),
      descSegments: hit.item.description ? segment(hit.item.description, hit.descRanges) : [],
      pinned: this.palette.isPinned(hit.item.id),
      pinnable: this.palette.isPinnable(hit.item),
      needsUpgrade: this.palette.needsUpgrade(hit.item),
    };
  }

  private readonly flatIds = computed(() => this.palette.flatHits().map((h) => h.item.id));

  /**
   * Last value of `isOpen` this effect acted on. The open/close effect also
   * reads signals that change WHILE the palette is open (the query, and
   * therefore the results), so without this guard it re-ran on every
   * keystroke and re-captured `previouslyFocused` from whatever had focus
   * then — the palette's own input. Closing would then "restore" focus to
   * a detached element and silently drop the user at <body>.
   */
  private wasOpen = false;

  constructor() {
    effect(() => {
      const open = this.palette.isOpen();
      if (open === this.wasOpen) return;
      this.wasOpen = open;

      if (open) {
        if (this.isBrowser) {
          const active = document.activeElement;
          // <body> is what `activeElement` reports when nothing is focused.
          // Handing focus back to it on close would be a no-op that reads
          // like a restore, so don't record it in the first place.
          this.previouslyFocused =
            active instanceof HTMLElement && active !== document.body ? active : null;
        }
        // setTimeout(0), not queueMicrotask: the @if above only materialises
        // the input in the task that follows this effect, so a microtask
        // still finds `inputEl` undefined.
        setTimeout(() => this.inputEl?.nativeElement.focus(), 0);
      } else if (this.isBrowser) {
        // Focus must not fall back to <body> — a keyboard user would lose
        // their place in the page they opened the palette from.
        const target = this.previouslyFocused;
        this.previouslyFocused = null;
        if (target?.isConnected) setTimeout(() => target.focus(), 0);
      }

      // The dashboard behind the palette must not scroll under the scrim.
      // Removing the scrollbar would otherwise widen the page and shove the
      // whole dashboard sideways the instant the palette opens, so pay back
      // its width as padding. (Zero on overlay-scrollbar platforms.)
      if (this.isBrowser) {
        const body = document.body;
        if (open) {
          const gap = window.innerWidth - document.documentElement.clientWidth;
          body.style.overflow = 'hidden';
          if (gap > 0) body.style.paddingRight = `${gap}px`;
        } else {
          body.style.overflow = '';
          body.style.paddingRight = '';
        }
      }
    }, { allowSignalWrites: true });

    // Results change under the cursor as the query narrows; an activeId that
    // no longer exists would make Enter do nothing at all.
    effect(() => {
      const ids = this.flatIds();
      if (!this.palette.isOpen()) return;
      if (!ids.includes(this.activeId() ?? '')) this.activeId.set(ids[0] ?? null);
    }, { allowSignalWrites: true });
  }

  onInput(event: Event): void {
    this.palette.setQuery((event.target as HTMLInputElement).value);
    this.listEl?.nativeElement.scrollTo({ top: 0 });
  }

  clearQuery(): void {
    this.palette.setQuery('');
    this.inputEl?.nativeElement.focus();
  }

  select(item: CommandItem): void {
    this.palette.execute(item);
  }

  togglePin(event: Event, id: string): void {
    event.stopPropagation();   // the row underneath would otherwise navigate
    this.palette.togglePin(id);
  }

  /** Escape closes even if focus has left the panel (e.g. after a scrim click). */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.palette.isOpen()) this.palette.close();
  }

  onKeydown(event: KeyboardEvent): void {
    const ids = this.flatIds();

    if (event.key === 'Escape') {
      event.preventDefault();
      this.palette.close();
      return;
    }
    if (!ids.length) return;

    const current = ids.indexOf(this.activeId() ?? '');

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.setActive(ids[(current + 1) % ids.length]);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.setActive(ids[(current - 1 + ids.length) % ids.length]);
    } else if (event.key === 'Home') {
      event.preventDefault();
      this.setActive(ids[0]);
    } else if (event.key === 'End') {
      event.preventDefault();
      this.setActive(ids[ids.length - 1]);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const item = this.palette.flatHits().find((h) => h.item.id === this.activeId())?.item;
      if (item) this.select(item);
    } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'p') {
      // Pin without reaching for the mouse. Cmd+P would otherwise print the
      // page from under the open palette.
      const id = this.activeId();
      const item = this.palette.flatHits().find((h) => h.item.id === id)?.item;
      if (item && this.palette.isPinnable(item)) {
        event.preventDefault();
        this.palette.togglePin(item.id);
      }
    }
  }

  /** Keyboard selection has to stay visible once the list overflows. */
  private setActive(id: string): void {
    this.activeId.set(id);
    if (!this.isBrowser) return;
    setTimeout(() => {
      this.listEl?.nativeElement
        .querySelector(`#cmdk-${CSS.escape(id)}`)
        ?.scrollIntoView({ block: 'nearest' });
    }, 0);
  }
}

/** Splits `text` into alternating plain / highlighted runs for the template. */
function segment(text: string, ranges: ReadonlyArray<readonly [number, number]>): Segment[] {
  if (!ranges.length) return [{ text, hit: false }];
  const out: Segment[] = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) out.push({ text: text.slice(cursor, start), hit: false });
    out.push({ text: text.slice(start, end), hit: true });
    cursor = end;
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), hit: false });
  return out;
}
