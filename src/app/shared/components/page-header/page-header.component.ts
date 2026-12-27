import { Component, ChangeDetectionStrategy, input } from '@angular/core';

/**
 * Standard header for informational public pages (legal, about, contact).
 *
 * Replaces the two different full-bleed gradient bands these pages used — one
 * dark slate, one brand purple — with a single quiet header. Keeps headings at
 * a readable size instead of the previous `text-5xl` / `py-20` bands that
 * pushed the actual content below the fold.
 */
@Component({
  selector: 'app-page-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Composition note (2026 redesign): a plain bordered band with the
         heading at an arbitrary size. It now carries the same hairline-grid
         treatment as the hero, pricing header and closing CTA, and uses the
         shared type scale — so About/Contact/legal read as the same product
         as the marketing pages rather than as a bolted-on section. -->
    <header class="relative overflow-hidden border-b border-border bg-elevated">
      <div class="pointer-events-none absolute inset-0 bg-pattern-grid bg-[length:64px_64px] opacity-60
                  [mask-image:radial-gradient(ellipse_70%_90%_at_25%_0%,#000_30%,transparent_100%)]
                  [-webkit-mask-image:radial-gradient(ellipse_70%_90%_at_25%_0%,#000_30%,transparent_100%)]"
           aria-hidden="true"></div>
      <div class="container-app relative max-w-3xl py-12 sm:py-16">
        @if (eyebrow()) {
          <p class="eyebrow mb-3">{{ eyebrow() }}</p>
        }
        <h1 class="display-2">{{ heading() }}</h1>
        @if (subheading()) {
          <p class="mt-4 max-w-2xl text-[0.9375rem] leading-relaxed text-content-secondary sm:text-base">
            {{ subheading() }}
          </p>
        }
        @if (meta()) {
          <p class="mt-5 inline-flex items-center rounded-full border border-border bg-surface-light
                    px-3 py-1 text-xs text-content-muted">{{ meta() }}</p>
        }
      </div>
    </header>
  `,
})
export class PageHeaderComponent {
  heading = input.required<string>();
  eyebrow = input<string>('');
  subheading = input<string>('');
  /** Secondary line such as "Last updated: May 2026". */
  meta = input<string>('');
}
