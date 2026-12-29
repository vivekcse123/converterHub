import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

interface ProductCategory {
  title: string;
  desc: string;
  route: string;
  queryParams?: Record<string, string>;
  iconPath: string;
  /** Marks the two tiles that span two columns on wide screens. */
  wide?: boolean;
  /** Short proof shown on the wide tiles only. */
  meta?: string;
}

/**
 * Product families.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * This was eight identical cards in a 4-up grid, each with its own icon hue
 * (primary / indigo / red / cyan / fuchsia / violet / emerald / amber). Two
 * things were wrong with that: every product looked equally important, so
 * the grid gave the reader nowhere to start; and the eight hues were the
 * single biggest source of the "random colours" problem — none of them meant
 * anything, they were just per-card garnish.
 *
 * Now it is a bento: the two products the business actually leads with span
 * two columns and carry a line of proof, the rest sit in a quieter 2/4-up
 * row. Every icon tile uses the one brand tint (`.lp-icon-tile`), so
 * emphasis comes from size and position rather than from colour.
 */
@Component({
  selector: 'app-products-section',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lp-section bg-elevated">
      <div class="container-app">
        <div class="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div class="max-w-xl">
            <p class="eyebrow mb-3">Products</p>
            <h2 class="display-2">Everything you need, in one place.</h2>
          </div>
          <p class="section-subtitle max-w-sm sm:text-right">
            From your first resume to a live portfolio — eight focused product families,
            not forty scattered tools.
          </p>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          @for (p of products; track p.title) {
            <a
              [routerLink]="p.route"
              [queryParams]="p.queryParams ?? null"
              [class]="tileClass(p)"
            >
              <span class="lp-icon-tile mb-4" aria-hidden="true">
                <svg class="h-[1.125rem] w-[1.125rem]" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="1.75">
                  <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="p.iconPath"/>
                </svg>
              </span>

              <h3 [class]="titleClass(p)">{{ p.title }}</h3>
              <p class="mt-1.5 text-[0.8125rem] leading-relaxed text-content-secondary">{{ p.desc }}</p>

              @if (p.meta) {
                <p class="mt-3 text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-content-muted">
                  {{ p.meta }}
                </p>
              }

              <span class="mt-auto pt-4 inline-flex items-center gap-1 text-[0.8125rem] font-medium
                           text-primary-600 dark:text-primary-400">
                Explore
                <svg class="h-3.5 w-3.5 transition-transform duration-base group-hover:translate-x-0.5"
                     viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/>
                </svg>
              </span>
            </a>
          }
        </div>
      </div>
    </section>
  `,
})
export class ProductsSectionComponent {
  /** Built in TS rather than with [class.x] bindings: Tailwind arbitrary
   *  values contain square brackets, which Angular's template parser reads
   *  as part of the binding syntax (`[class.text-[0.9375rem]]` does not
   *  parse). Returning the whole string also avoids two competing
   *  same-specificity size utilities landing on one element. */
  tileClass(p: ProductCategory): string {
    return 'lp-card-hover group relative flex flex-col '
      + (p.wide ? 'p-6 lg:col-span-2' : 'p-5');
  }

  titleClass(p: ProductCategory): string {
    return 'font-semibold text-content-primary ' + (p.wide ? 'text-base' : 'text-[0.9375rem]');
  }

  readonly products: ProductCategory[] = [
    { title: 'Resume Builder', desc: 'ATS-optimized resumes with live scoring, AI bullet points and a one-click print-ready PDF.', route: '/resume-builder', wide: true, meta: '77 templates · live ATS score', iconPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { title: 'Portfolio Builder', desc: 'A hosted, shareable portfolio page with your bio, projects and skills — live in minutes.', route: '/portfolio', wide: true, meta: '5 templates · free hosting', iconPath: 'M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9zM3 12h18M12 3c2.2 2.6 2.2 15.4 0 18M12 3c-2.2 2.6-2.2 15.4 0 18' },
    { title: 'PDF Tools', desc: 'Merge, split, compress, sign and edit PDFs in the browser.', route: '/tools', queryParams: { category: 'pdf' }, iconPath: 'M4 6a2 2 0 012-2h7l5 5v9a2 2 0 01-2 2H6a2 2 0 01-2-2V6z M13 4v5h5 M9 15h6' },
    { title: 'Image Tools', desc: 'Convert, resize, crop and compress photos and graphics.', route: '/tools', queryParams: { category: 'image' }, iconPath: 'M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5z M8.5 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z M21 15l-5-5-9 9' },
    { title: 'ATS Checker', desc: 'Instant ATS score, keyword gaps and fixes before you apply.', route: '/ats-resume-checker', iconPath: 'M9 12.5l2 2 4-4.5M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z' },
    { title: 'AI Tools', desc: 'AI writing, rewriting and scoring built into every builder.', route: '/resume-builder', queryParams: { ai: 'writer' }, iconPath: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z' },
    { title: 'File Converters', desc: 'Word, Excel, CSV, HTML, Markdown and more — every common document and image format.', route: '/tools', wide: true, meta: '38 tools · no sign-up', iconPath: 'M4 4v5h5 M20 20v-5h-5 M5.6 15A8 8 0 0119 9M18.4 9A8 8 0 015 15' },
    { title: 'Document Tools', desc: 'Extract, organize and transform documents in bulk, straight from the browser.', route: '/tools', queryParams: { category: 'document' }, wide: true, meta: 'Bulk · OCR · reorder', iconPath: 'M3 7a2 2 0 012-2h4l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z' },
  ];
}
