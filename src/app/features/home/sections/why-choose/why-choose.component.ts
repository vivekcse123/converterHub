import { Component, ChangeDetectionStrategy } from '@angular/core';

interface WhyChooseFeature {
  title: string;
  desc: string;
  iconPath: string;
}

/**
 * Why ApnaConverter.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * This was the fourth consecutive 4-up grid of bordered cards on the page.
 * The content is a spec list — eight short factual claims — so it is now set
 * as one, with hairline rules instead of eight separate boxes. Dropping the
 * card chrome is what makes it read differently from the sections above and
 * below it, and it halves the vertical space the same information took.
 *
 * Every claim here is enforced somewhere in the codebase (2h purge, no
 * watermark on free exports, browser-side conversion). Do not add a claim
 * that cannot be pointed at.
 */
@Component({
  selector: 'app-why-choose',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="features" class="lp-section bg-elevated scroll-mt-16">
      <div class="container-app">
        <div class="mb-10 max-w-2xl">
          <p class="eyebrow mb-3">Why ApnaConverter</p>
          <h2 class="display-2">Built for speed, privacy, and results.</h2>
          <p class="section-subtitle mt-4">
            No dark patterns, no watermarks on free plans, no waiting around.
          </p>
        </div>

        <ul class="grid grid-cols-1 gap-x-12 sm:grid-cols-2 lg:grid-cols-2">
          @for (f of features; track f.title) {
            <li class="flex items-start gap-4 border-b border-border py-5">
              <span class="lp-icon-tile mt-0.5" aria-hidden="true">
                <svg class="h-[1.125rem] w-[1.125rem]" viewBox="0 0 24 24" fill="none"
                     stroke="currentColor" stroke-width="1.75">
                  <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="f.iconPath"/>
                </svg>
              </span>
              <div class="min-w-0">
                <h3 class="text-[0.9375rem] font-semibold text-content-primary">{{ f.title }}</h3>
                <p class="mt-1 text-[0.8125rem] leading-relaxed text-content-secondary">{{ f.desc }}</p>
              </div>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class WhyChooseComponent {
  readonly features: WhyChooseFeature[] = [
    { title: 'Fast Processing', desc: 'Most files convert in seconds, right in your browser.', iconPath: 'M13 2L4.5 13.5H11L10 22l9-11.5H12l1-8.5z' },
    { title: 'Secure Files', desc: 'Uploads are encrypted in transit and auto-deleted after processing.', iconPath: 'M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3z' },
    { title: 'AI Powered', desc: 'AI writing and scoring built into the resume and cover letter tools.', iconPath: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z' },
    { title: 'No Watermark', desc: 'Free templates and exports stay clean, no branding added.', iconPath: 'M5 13l4 4L19 7' },
    { title: 'Cross Platform', desc: 'Works on any device with a browser: desktop, tablet, or phone.', iconPath: 'M4 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6a2 2 0 01-2-2V5zM9 21h6' },
    { title: 'Free to Use', desc: 'Core tools and 55 of the 77 resume templates are free, permanently.', iconPath: 'M12 8c-3 0-3 3 0 3s3 3 0 3M12 6v2m0 8v2' },
    { title: 'Cloud Processing', desc: 'No installs, everything runs on our servers and syncs instantly.', iconPath: 'M7 18a4 4 0 01-1-7.9A5 5 0 0115.9 8H16a4 4 0 011 7.9M12 12v6m0-6l-2.5 2.5M12 12l2.5 2.5' },
    { title: 'Privacy First', desc: 'We never sell your data or resell your resume content.', iconPath: 'M12 2l8 3v6c0 5-3.4 8.7-8 11-4.6-2.3-8-6-8-11V5l8-3zM9.5 12l1.8 1.8L15 10' },
  ];
}
