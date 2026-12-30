import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import type { IconName } from '../../../../shared/data/icon-paths.data';

/**
 * Trust section.
 *
 * This slot previously held a testimonial carousel with invented reviewers,
 * an invented "4.8/5 from 320+ reviews" rating and placement claims naming
 * real employers. None of it came from a review source, so it was removed
 * rather than restyled — fabricated social proof is a liability, not a
 * conversion aid, and the brief forbids it.
 *
 * What replaces it is deliberately narrow: every line below is a property of
 * the product that can be checked in the codebase. If one stops being true,
 * delete it here. Do not add a claim to this list that you cannot point at
 * code for.
 *
 * Provenance of each claim:
 *   38 tools      — TOOLS registry in core/models/tool.model.ts
 *   no account    — converter routes use optionalAuth; outputs are released
 *                   by a per-file download token, not a login
 *   2-hour delete — FILE_EXPIRY_HOURS (default 2) swept hourly by
 *                   utils/fileCleanup.js
 *   on-device bg  — @imgly/background-removal runs in the browser; the image
 *                   is never uploaded
 */
interface TrustPoint {
  icon: IconName;
  title: string;
  body: string;
}

@Component({
  selector: 'app-testimonials',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    <!-- Composition note (2026 redesign): this was a fourth 4-up grid of
         bordered cards. The content is four parallel guarantees, so it is now
         four columns divided by vertical rules — same information, no card
         chrome, and visually distinct from the spec list further up the page.
         Numbering makes the parallelism explicit. -->
    <section class="lp-section bg-elevated">
      <div class="container-app">
        <div class="mx-auto mb-12 max-w-2xl text-center">
          <p class="eyebrow mb-3 justify-center">Checkable, not impressive</p>
          <h2 class="display-2">No account, no watermark, no catch</h2>
          <p class="section-subtitle mt-4">
            Every claim here is something you can verify on your first visit.
            We would rather be checkable than impressive.
          </p>
        </div>

        <ul class="mx-auto grid max-w-6xl list-none grid-cols-1 gap-y-8 p-0 sm:grid-cols-2 lg:grid-cols-4 lg:gap-y-0">
          @for (point of points; track point.title; let i = $index) {
            <li class="px-0 lg:px-6 lg:border-l lg:border-border lg:first:border-l-0 lg:first:pl-0">
              <div class="flex items-center gap-2.5">
                <span class="lp-icon-tile">
                  <app-icon [name]="point.icon" [size]="18" />
                </span>
                <span class="text-[0.6875rem] font-bold tracking-[0.08em] text-content-muted numeric">
                  0{{ i + 1 }}
                </span>
              </div>
              <h3 class="mt-4 text-[0.9375rem] font-semibold text-content-primary">
                {{ point.title }}
              </h3>
              <p class="mt-1.5 text-[0.8125rem] leading-relaxed text-content-secondary">
                {{ point.body }}
              </p>
            </li>
          }
        </ul>

        <p class="mt-12 text-center text-[0.8125rem] text-content-secondary">
          <a routerLink="/tools"
             class="font-semibold text-primary-600 underline decoration-primary-300 underline-offset-4
                    hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-primary-500 rounded dark:text-primary-400 dark:hover:text-primary-300"
            >Browse all 38 tools</a>.
          No sign-up is required to use them.
        </p>
      </div>
    </section>
  `,
})
export class TestimonialsComponent {
  readonly points: TrustPoint[] = [
    {
      icon: 'zap',
      title: 'Start without an account',
      body: 'Upload, convert and download the result as a guest. Registration only unlocks saving work to the cloud.',
    },
    {
      icon: 'shield-check',
      title: 'Files deleted within 2 hours',
      body: 'Uploads and converted output are swept automatically. Nothing is kept once you have your file.',
    },
    {
      icon: 'layout-grid',
      title: '38 tools in one place',
      body: 'PDF, image and document conversion plus resume, biodata and portfolio builders in one consistent interface.',
    },
    {
      icon: 'lock',
      title: 'Background removal stays local',
      body: 'The background remover runs entirely in your browser. That photo is never sent to a server.',
    },
  ];
}
