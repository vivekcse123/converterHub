import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule, NgComponentOutlet, isPlatformBrowser } from '@angular/common';
import { ResumeTemplateMeta, getTemplateDefaultAccent } from '../../data/resume-templates.data';
import { createSampleResume } from '../../data/resume-defaults';
import { ResumeData } from '../../models/resume.model';
import { computeDesignVarsCss } from '../preview/resume-preview.component';

/** Rendered width of one A4 page at 96dpi — `.resume-page` is `width: 210mm`. */
const PAGE_W = 793.7;
/** ...and `min-height: 297mm`. */
const PAGE_H = 1122.5;

/**
 * A real, miniature render of a resume template.
 *
 * Every template picker in the app used to fake this with grey skeleton bars
 * and a gradient header block, which made 77 visually distinct templates look
 * like five. This renders the actual template component at scale instead, so a
 * thumbnail is a truthful preview of what the user is about to apply.
 *
 * The page is laid out at its true 794px width and scaled down with a
 * transform, which keeps the template's own `mm`/`pt` typography intact — the
 * thumbnail is the same DOM the preview and the PDF exporter render.
 */
@Component({
  selector: 'app-template-thumb',
  standalone: true,
  imports: [CommonModule, NgComponentOutlet],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div #box
         class="relative overflow-hidden bg-white"
         [style.aspect-ratio]="fit() === 'page' ? '210 / 297' : null"
         [style.height.px]="fit() === 'top' ? cropHeight() : null">

      @defer (on viewport; prefetch on idle) {
        <div class="absolute top-0 left-0 pointer-events-none select-none"
             aria-hidden="true"
             [attr.style]="pageStyle()">
          <ng-container *ngComponentOutlet="meta().component; inputs: { resume: sample() }" />
        </div>
      } @placeholder {
        <div class="absolute inset-0 bg-slate-50 dark:bg-slate-800 animate-pulse"></div>
      }

      <!-- Hairline inset so a white template still reads as a sheet of paper. -->
      <div class="absolute inset-0 ring-1 ring-inset ring-black/5 pointer-events-none"></div>
    </div>
  `,
})
export class TemplateThumbComponent implements AfterViewInit, OnDestroy {
  private readonly platformId = inject(PLATFORM_ID);
  @ViewChild('box', { static: true }) private box!: ElementRef<HTMLElement>;

  readonly meta = input.required<ResumeTemplateMeta>();

  /**
   * Resume to render. Defaults to the shared sample persona; pass the user's
   * own resume where the thumbnail is answering "how would *my* resume look in
   * this template?" (the in-editor pickers do).
   */
  readonly resume = input<ResumeData | null>(null);

  /**
   * `page` shows the whole A4 sheet (right for a dense picker grid).
   * `top` crops to the top of the page at a larger, more readable scale
   * (right for a big gallery card).
   */
  readonly fit = input<'page' | 'top'>('page');

  /** Visible height, in px, when `fit="top"` crops the page. */
  readonly cropHeight = input(410);

  readonly PAGE_W = PAGE_W;
  readonly PAGE_H = PAGE_H;

  /** Measured so the page fits the box exactly at any column width. */
  private readonly boxWidth = signal(0);
  private ro?: ResizeObserver;

  readonly scale = computed(() => {
    const w = this.boxWidth();
    // Before the first measurement (and during SSR) fall back to a typical
    // picker column so the server-rendered markup is not wildly mis-scaled.
    return (w > 0 ? w : 170) / PAGE_W;
  });

  private readonly cached = computed(() => createSampleResume(this.meta().id));

  readonly sample = computed<ResumeData>(() => {
    const own = this.resume();
    // Keep the user's content but render it through *this* template, so the
    // grid shows 77 layouts of one resume rather than 77 copies of a persona.
    return own ? { ...own, templateId: this.meta().id } : this.cached();
  });

  readonly designVars = computed(() => {
    const own = this.resume();
    return computeDesignVarsCss(
      own?.design ?? { accentColor: getTemplateDefaultAccent(this.meta()) },
    );
  });

  /** One `style` attribute — geometry plus the template's design custom
   *  properties — mirroring how the gallery already scales live previews. */
  readonly pageStyle = computed(() =>
    `width:${PAGE_W}px;min-height:${PAGE_H}px;`
    + `transform-origin:top left;transform:scale(${this.scale()});`
    + this.designVars(),
  );

  ngAfterViewInit(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const el = this.box.nativeElement;
    this.boxWidth.set(el.clientWidth);
    this.ro = new ResizeObserver(() => this.boxWidth.set(el.clientWidth));
    this.ro.observe(el);
  }

  ngOnDestroy(): void {
    this.ro?.disconnect();
  }
}
