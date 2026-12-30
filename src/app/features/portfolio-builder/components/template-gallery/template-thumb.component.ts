import {
  Component, ChangeDetectionStrategy, ElementRef, OnDestroy, AfterViewInit,
  computed, inject, input, signal,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { getTemplateMeta } from '../../data/portfolio-templates.data';
import { demoPortfolioForTemplate } from '../../data/portfolio-demo-content.data';
import { templateComponentSignal } from '../../themes/shared/template-loader';

/** Design width the template is rendered at before being scaled down. */
const DESIGN_WIDTH = 1440;

/**
 * A real render of a template, scaled to fit its container.
 *
 * This is the genuine component the public site uses, mounted with realistic
 * sample content and shrunk with a CSS transform — not a screenshot, not a
 * gradient placeholder, and not a skeleton. That matters because a template
 * card's whole job is to answer "what will my site look like", and a mockup
 * cannot answer it honestly.
 *
 * Mounting five full sites at once is not cheap, so the render is deferred
 * until the card scrolls near the viewport and kept mounted afterwards to avoid
 * re-render flicker.
 */
@Component({
  selector: 'app-template-thumb',
  standalone: true,
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block relative w-full h-full overflow-hidden bg-slate-100 dark:bg-slate-800' },
  template: `
    @if (mounted()) {
      <!-- aria-hidden: this is decorative chrome for the card. The card's own
           heading and description carry the accessible name, and exposing a
           whole scaled-down website to a screen reader would bury it. -->
      <div class="absolute top-0 left-0 origin-top-left pointer-events-none select-none"
           aria-hidden="true"
           [style.width.px]="DESIGN_WIDTH"
           [style.transform]="'scale(' + scale() + ')'">
        <ng-container [ngComponentOutlet]="templateComponent()" [ngComponentOutletInputs]="inputs()" />
      </div>
    } @else {
      <div class="absolute inset-0 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900"
           aria-hidden="true"></div>
    }
  `,
})
export class TemplateThumbComponent implements AfterViewInit, OnDestroy {
  readonly templateId = input.required<string>();

  private readonly host = inject(ElementRef<HTMLElement>);

  readonly DESIGN_WIDTH = DESIGN_WIDTH;
  readonly mounted = signal(false);
  private readonly hostWidth = signal(0);

  private resizeObserver?: ResizeObserver;
  private intersectionObserver?: IntersectionObserver;

  readonly templateComponent = templateComponentSignal(this.templateId);
  readonly inputs = computed(() => ({
    portfolio: demoPortfolioForTemplate(this.templateId()),
    live: false,
  }));

  readonly scale = computed(() => {
    const w = this.hostWidth();
    return w > 0 ? w / DESIGN_WIDTH : 0.2;
  });

  ngAfterViewInit(): void {
    const el = this.host.nativeElement;

    this.resizeObserver = new ResizeObserver(entries => {
      const width = entries[0]?.contentRect.width;
      if (width) this.hostWidth.set(width);
    });
    this.resizeObserver.observe(el);

    this.intersectionObserver = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          this.mounted.set(true);
          this.intersectionObserver?.disconnect();
        }
      },
      { rootMargin: '250px' }
    );
    this.intersectionObserver.observe(el);
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
  }
}
