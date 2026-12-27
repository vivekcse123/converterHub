import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  OnDestroy,
  Output,
  PLATFORM_ID,
  ViewChild,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule, NgComponentOutlet, isPlatformBrowser } from '@angular/common';
import { DEFAULT_DESIGN, DesignSettings, ResumeData } from '../../models/resume.model';
import { getTemplateMeta } from '../../data/resume-templates.data';

const FONT_FAMILIES: Record<DesignSettings['fontFamily'], string> = {
  inter:   "'Inter', Arial, Helvetica, sans-serif",
  roboto:  "'Roboto', Arial, Helvetica, sans-serif",
  georgia: "Georgia, 'Times New Roman', serif",
};

const LEGACY_SIZE_SCALES: Record<DesignSettings['fontSize'], number> = {
  small:  9.5,
  medium: 10.5,
  large:  11.5,
};

const BASE_PT = 10.5;

const SPACING_MAP: Record<DesignSettings['lineHeight'], string> = {
  compact:   '1.3',
  standard:  '1.5',
  spacious:  '1.75',
};

/** Page dimensions in mm per paper size — must match the `pageSize`/`contentWidthMm`
 *  math in the backend's `renderHtml` controller (`resume.controller.js`) exactly,
 *  since that's the other half of what has to stay in visual sync with this. */
export const PAGE_SIZE_MM: Record<DesignSettings['paperSize'], { width: number; height: number }> = {
  a4:     { width: 210, height: 297 },
  letter: { width: 216, height: 279 },
};

/**
 * Fallback top/bottom page margin, in mm, for a template that reserves no
 * vertical padding of its own on `.resume-page` (a full-bleed header design).
 * Templates that do declare padding get exactly that, measured live — see
 * `recalculatePages()`.
 *
 * The preview is one continuously-flowing box, so it cannot *show* the margin
 * that reappears at the top of each exported page — but `recalculatePages()`
 * has to account for it or the break guides drift further out of place with
 * every page. Must match `DEFAULT_V_MARGIN_MM` in the backend's `renderHtml`
 * (`resume.controller.js`), which is the half of this that actually prints.
 */
export const EXPORT_PAGE_MARGIN_MM = 14;

/**
 * Computes the inline CSS string that sets all template design tokens
 * (`--r-accent`, `--r-font`, `--r-size`, `--r-spacing`, `--r-page-width`,
 * `--r-page-height`, etc.) from a partial design object.  Exported so
 * thumbnails outside `ResumePreviewComponent`, and the PDF export service's
 * off-screen render path, can apply the same tokens without duplicating
 * this logic — a previous duplicate copy of this math in the PDF service
 * is exactly how the paper-size preview/export mismatch happened.
 */
export function computeDesignVarsCss(design?: Partial<DesignSettings>): string {
  const d: DesignSettings = { ...DEFAULT_DESIGN, ...(design ?? {}) };
  const hex = (d.accentColor || '#1e293b').replace(/^#/, '').padEnd(6, '0');
  const r   = parseInt(hex.slice(0, 2), 16) || 0;
  const g   = parseInt(hex.slice(2, 4), 16) || 0;
  const b   = parseInt(hex.slice(4, 6), 16) || 0;
  const basePt    = typeof d.baseFontPt === 'number' && d.baseFontPt > 0
    ? d.baseFontPt
    : (LEGACY_SIZE_SCALES[d.fontSize ?? 'medium'] ?? BASE_PT);
  const sizeScale = (basePt / BASE_PT).toFixed(4);
  const page      = PAGE_SIZE_MM[d.paperSize ?? 'a4'] ?? PAGE_SIZE_MM.a4;
  return [
    `--r-accent:${d.accentColor}`,
    `--r-accent-12:rgba(${r},${g},${b},0.12)`,
    `--r-accent-25:rgba(${r},${g},${b},0.25)`,
    `--r-font:${FONT_FAMILIES[d.fontFamily] ?? FONT_FAMILIES['inter']}`,
    `--r-size:${sizeScale}`,
    `--r-spacing:${SPACING_MAP[d.lineHeight ?? 'standard']}`,
    `--r-page-width:${page.width}mm`,
    `--r-page-height:${page.height}mm`,
  ].join(';');
}

/** One page-break guide segment, spanning the column flow it belongs to. */
export interface PageBreakGuide {
  top: number;
  left: number;
  width: number;
  /** Only the leftmost segment of a given break carries the text label. */
  label: boolean;
}

@Component({
  selector: 'app-resume-preview',
  standalone: true,
  imports: [CommonModule, NgComponentOutlet],
  templateUrl: './resume-preview.component.html',
  styleUrl: './resume-preview.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResumePreviewComponent implements AfterViewInit, OnDestroy {
  readonly resume = input.required<ResumeData>();
  /** When true, shows the zoom toolbar + page count. Set to false for compact thumbnails. */
  readonly showControls = input(true);
  /** Page-break guides, independent of the zoom toolbar: the desktop builder supplies its
   *  own toolbar chrome but still needs to show users where the exported PDF will cut.
   *  Defaults to following `showControls`. */
  readonly showPageGuides = input<boolean | null>(null);
  readonly pageGuidesVisible = computed(() => this.showPageGuides() ?? this.showControls());
  /** Page count of the last exported PDF, when it was produced from exactly the
   *  resume currently being edited. Null means we only have an estimate, and the
   *  label says so — the editor cannot know where Chromium will break pages. */
  readonly confirmedPageCount = input<number | null>(null);
  /** Emits the estimated page count so a parent that hides the controls can
   *  still show it (labelled as an estimate). */
  @Output() readonly pageCountChange = new EventEmitter<number>();

  @ViewChild('pageHost') pageHost?: ElementRef<HTMLElement>;
  @ViewChild('scrollHost') scrollHost?: ElementRef<HTMLElement>;

  private readonly platformId = inject(PLATFORM_ID);
  private readonly cdr = inject(ChangeDetectorRef);
  private resizeObserver?: ResizeObserver;

  // Force this view and descendants to re-check whenever the resume signal changes.
  // NgComponentOutlet's setInput() can miss OnPush re-render; this guarantees it.
  private readonly _forceCheck = effect(() => {
    this.resume();
    this.cdr.markForCheck();
  });

  readonly zoom = signal(1);
  /** When true, zoom auto-adjusts to fit the available width (no horizontal scrolling). */
  readonly autoFit = signal(true);
  readonly pageBreaks = signal<PageBreakGuide[]>([]);
  readonly pageCount = signal(1);

  readonly templateComponent = computed(() => getTemplateMeta(this.resume().templateId).component);
  readonly templateInputs = computed(() => ({ resume: this.resume() }));

  /** CSS custom properties passed to the template wrapper so all child CSS can use var(--r-accent) etc. */
  readonly designVars = computed<string>(() => computeDesignVarsCss(this.resume().design));

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId) || !this.pageHost || !this.scrollHost) return;

    this.resizeObserver = new ResizeObserver(() => {
      this.recalculateFit();
      this.recalculatePages();
    });
    this.resizeObserver.observe(this.pageHost.nativeElement);
    this.resizeObserver.observe(this.scrollHost.nativeElement);
    // Defer first measurement until child template content has rendered.
    setTimeout(() => {
      this.recalculateFit();
      this.recalculatePages();
    }, 50);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
  }

  zoomIn(): void {
    this.autoFit.set(false);
    this.zoom.update(z => Math.min(1.5, Math.round((z + 0.1) * 10) / 10));
  }

  zoomOut(): void {
    this.autoFit.set(false);
    this.zoom.update(z => Math.max(0.3, Math.round((z - 0.1) * 10) / 10));
  }

  /** Re-enables auto-fit so the page scales to exactly fill the available width. */
  resetZoom(): void {
    this.autoFit.set(true);
    this.recalculateFit();
  }

  /** Scales the page down (never up) to fit the preview pane width, avoiding horizontal scroll. */
  private recalculateFit(): void {
    if (!this.autoFit()) return;
    const page = this.pageHost?.nativeElement;
    const scroll = this.scrollHost?.nativeElement;
    if (!page || !scroll || !page.offsetWidth) return;
    const available = scroll.clientWidth - 32; // account for p-4 padding
    if (available <= 0) return;
    const fit = Math.min(1, available / page.offsetWidth);
    this.zoom.set(Math.round(fit * 100) / 100);
  }

  /** Sums `offsetTop` from `node` up through its `offsetParent` chain until it
   *  reaches `ancestor`, giving node's top position relative to that ancestor.
   *  Unlike `getBoundingClientRect()`, this is unaffected by the CSS `transform:
   *  scale(zoom)` applied to an ancestor of `pageHost` for on-screen zooming —
   *  `offsetTop` is a pure layout value, so no un-scaling is needed to match it
   *  against the page-height values below (also computed from unscaled layout). */
  private static offsetTopWithin(node: HTMLElement, ancestor: HTMLElement): number {
    let top = 0;
    let current: HTMLElement | null = node;
    while (current && current !== ancestor) {
      top += current.offsetTop;
      current = current.offsetParent as HTMLElement | null;
    }
    return current === ancestor ? top : node.offsetTop;
  }

  /** Horizontal counterpart of `offsetTopWithin`. */
  private static offsetLeftWithin(node: HTMLElement, ancestor: HTMLElement): number {
    let left = 0;
    let current: HTMLElement | null = node;
    while (current && current !== ancestor) {
      left += current.offsetLeft;
      current = current.offsetParent as HTMLElement | null;
    }
    return current === ancestor ? left : node.offsetLeft;
  }

  private recalculatePages(): void {
    const el = this.pageHost?.nativeElement;
    if (!el || !el.offsetWidth) return;
    const page = PAGE_SIZE_MM[this.resume().design?.paperSize ?? 'a4'] ?? PAGE_SIZE_MM.a4;
    const pxPerMm = el.offsetWidth / page.width;
    const contentHeightPx = el.scrollHeight;
    const hostWidth = el.offsetWidth;

    // How much of each exported page the content actually gets. The export
    // zeroes `.resume-page`'s padding and hands the margin to Chromium's print
    // engine instead, so every physical page loses 2 x EXPORT_PAGE_MARGIN_MM —
    // measuring against the full 297mm sheet (as this used to) overestimated
    // each page by 28mm and put the guides progressively too low.
    //
    // "Self-margined" templates (full-bleed header, two-column sidebar) supply
    // their own margin via inner padding and so get no left/right page margin
    // and no top margin on page 1 — detected here exactly the way the export
    // detects it, from `.resume-page`'s own computed padding, so the two can't
    // disagree. See `selfMargined` in `resume-pdf.service.ts`.
    const resumePageEl = el.querySelector<HTMLElement>('.resume-page') ?? el;
    const pageStyle = getComputedStyle(resumePageEl);
    const padTopPx = parseFloat(pageStyle.paddingTop) || 0;
    const padBottomPx = parseFloat(pageStyle.paddingBottom) || 0;
    // Mirrors MIN_SELF_MARGIN_MM / DEFAULT_V_MARGIN_MM in the backend's
    // `renderHtml`: a template that reserves no padding of its own on an axis
    // is "self-margined" there and gets the default margin on pages 2+ only.
    const selfMarginThresholdPx = 2 * pxPerMm;
    const defaultVMarginPx = EXPORT_PAGE_MARGIN_MM * pxPerMm;
    const topIsSelfMargined = padTopPx < selfMarginThresholdPx;
    const marginTopPx    = topIsSelfMargined ? defaultVMarginPx : padTopPx;
    const marginBottomPx = padBottomPx < selfMarginThresholdPx ? defaultVMarginPx : padBottomPx;
    const firstPageUsablePx = page.height * pxPerMm
      - (topIsSelfMargined ? 0 : marginTopPx) - marginBottomPx;
    const otherPageUsablePx = page.height * pxPerMm - marginTopPx - marginBottomPx;

    // Break-atomic units mirroring `break-inside: avoid` in print.css
    // (`.resume-section` / `.resume-entry`). Only innermost matches are kept,
    // so an entry nested inside a section is the atom (finer-grained, more
    // accurate fit) — a section with no entries (e.g. a plain summary block)
    // is used as-is since it has no nested match.
    const allAtoms = Array.from(el.querySelectorAll<HTMLElement>('.resume-section, .resume-entry'));
    const atoms = allAtoms
      .filter(node => !node.querySelector('.resume-section, .resume-entry'))
      .map(node => ({
        top: ResumePreviewComponent.offsetTopWithin(node, el),
        left: ResumePreviewComponent.offsetLeftWithin(node, el),
        width: node.offsetWidth,
        height: node.offsetHeight,
      }))
      .sort((a, b) => a.top - b.top);

    if (!atoms.length) {
      // Template doesn't use the shared break-atom classes — fall back to a
      // naive height-multiple estimate rather than showing no guides at all.
      const guides: PageBreakGuide[] = [];
      for (let y = padTopPx + firstPageUsablePx; y < contentHeightPx - 1; y += otherPageUsablePx) {
        guides.push({ top: y, left: 0, width: hostWidth, label: true });
      }
      this.pageBreaks.set(guides);
      this.setPageCount(guides.length + 1);
      return;
    }

    // Two-column templates lay their sections out side by side, so walking
    // atoms in a single sequence adds both columns' heights together and
    // invents pages the export never produces. Group atoms into column flows
    // by horizontal overlap and paginate each flow on its own, the way
    // Chromium fragments each column independently.
    type Flow = { left: number; right: number; atoms: typeof atoms };
    const narrow = atoms.filter(a => a.width < hostWidth * 0.8);
    const flows: Flow[] = [];
    for (const atom of narrow) {
      const right = atom.left + atom.width;
      const hit = flows.find(f => {
        const overlap = Math.min(f.right, right) - Math.max(f.left, atom.left);
        return overlap >= Math.min(f.right - f.left, atom.width) * 0.5;
      });
      if (hit) {
        hit.left = Math.min(hit.left, atom.left);
        hit.right = Math.max(hit.right, right);
        hit.atoms.push(atom);
      } else {
        flows.push({ left: atom.left, right, atoms: [atom] });
      }
    }
    if (!flows.length) flows.push({ left: 0, right: hostWidth, atoms: [] });

    // A full-width atom occupies every column at its vertical position, so it
    // takes part in each flow's packing.
    for (const atom of atoms) {
      if (atom.width < hostWidth * 0.8) continue;
      for (const f of flows) f.atoms.push(atom);
    }

    // Pack each flow: fill the page until an atom doesn't fit, then move that
    // whole atom to the next page — never splitting it, matching
    // `break-inside: avoid`.
    const perFlow = flows.map(f => {
      const tops: number[] = [];
      // The content flow starts below `.resume-page`'s own top padding, and
      // page 1 may be taller than the rest (see firstPageUsablePx above).
      let pageStart = padTopPx;
      let usable = firstPageUsablePx;
      for (const atom of [...f.atoms].sort((a, b) => a.top - b.top)) {
        if (atom.top + atom.height - pageStart > usable && atom.top > pageStart) {
          tops.push(atom.top);
          pageStart = atom.top;
          usable = otherPageUsablePx;
        }
      }
      return { flow: f, tops };
    });

    const guides: PageBreakGuide[] = [];
    const maxBreaks = Math.max(...perFlow.map(p => p.tops.length));
    for (let i = 0; i < maxBreaks; i++) {
      const atThisBreak = perFlow.filter(p => p.tops[i] !== undefined);
      const leftmost = Math.min(...atThisBreak.map(p => p.flow.left));
      for (const p of atThisBreak) {
        guides.push({
          top: p.tops[i],
          left: p.flow.left,
          width: p.flow.right - p.flow.left,
          label: p.flow.left === leftmost,
        });
      }
    }

    this.pageBreaks.set(guides);
    this.setPageCount(maxBreaks + 1);
  }

  private setPageCount(n: number): void {
    if (this.pageCount() === n) return;
    this.pageCount.set(n);
    this.pageCountChange.emit(n);
  }
}
