import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

/**
 * Landing hero.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * The previous hero was a centred copy block beside a small greyscale
 * wireframe, on a white field with two blurred violet blobs. Three problems:
 * the blobs read as decoration rather than structure, the product visual was
 * too small to prove anything, and the whole band had the same vertical
 * rhythm as the eight sections below it — so the page opened with no anchor.
 *
 * This version:
 *  - sits on a hairline grid texture that fades out, which gives the band an
 *    edge without adding colour;
 *  - states the proof inline (ATS score, templates, price) instead of making
 *    the reader scroll to the stats strip;
 *  - renders the product visual at a size where the resume is actually
 *    legible, because that screenshot is the argument.
 */
@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative overflow-hidden border-b border-border bg-elevated">
      <!-- Hairline grid, faded at the edges. Texture, not ornament. -->
      <div class="pointer-events-none absolute inset-0 -z-10 bg-pattern-grid bg-[length:64px_64px]
                  [mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_35%,transparent_100%)]
                  [-webkit-mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,#000_35%,transparent_100%)]"
           aria-hidden="true"></div>
      <!-- One restrained brand wash behind the headline. -->
      <div class="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 -z-10
                  h-[28rem] w-[64rem] rounded-full bg-primary-500/[0.07] blur-3xl"
           aria-hidden="true"></div>

      <div class="container-app relative py-14 sm:py-20 lg:py-24">
        <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] gap-12 xl:gap-20 items-center">

          <!-- ── Copy ──────────────────────────────────────────────── -->
          <div class="max-w-xl">
            <span class="inline-flex items-center gap-2 rounded-full border border-border
                         bg-surface-light py-1 pl-1 pr-3 text-xs font-medium text-content-secondary">
              <span class="rounded-full bg-navy-900 px-2 py-0.5 text-[0.625rem] font-bold uppercase
                           tracking-[0.06em] text-white dark:bg-white dark:text-navy-900">Free</span>
              One platform, every career document
            </span>

            <h1 class="display-1 lg:text-[3.25rem] mt-6">
              Build your career,
              <span class="block text-primary-600 dark:text-primary-400">not just your resume.</span>
            </h1>

            <p class="mt-6 text-lg leading-relaxed text-content-secondary">
              Resumes, portfolios, cover letters and 38 file tools, designed to get you
              noticed and built to get you hired.
            </p>

            <div class="mt-8 flex flex-col sm:flex-row gap-3">
              <a routerLink="/resume-builder" class="btn-primary btn-lg">
                Start building free
                <app-icon name="arrow-right" [size]="16" />
              </a>
              <a routerLink="/tools" class="btn-secondary btn-lg">Explore 38 tools</a>
            </div>

            <!-- Proof row. Each figure is countable on this site; see
                 stats.component.ts for the same rule applied there. -->
            <dl class="mt-10 grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-lg)]
                       border border-border bg-border">
              @for (f of proof; track f.label) {
                <div class="bg-elevated px-4 py-3.5">
                  <dt class="text-[0.6875rem] font-semibold uppercase tracking-[0.06em] text-content-muted">
                    {{ f.label }}
                  </dt>
                  <dd class="mt-1 text-xl font-bold text-content-primary numeric">{{ f.value }}</dd>
                </div>
              }
            </dl>

            <ul class="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[0.8125rem] text-content-muted">
              @for (point of trustPoints; track point) {
                <li class="flex items-center gap-1.5">
                  <app-icon name="check-circle" [size]="14" class="text-success-fg" />
                  {{ point }}
                </li>
              }
            </ul>
          </div>

          <!-- ── Product visual ────────────────────────────────────────
               A legible miniature of the builder. Hidden below lg because
               at tablet width it shrinks to the unreadable wireframe this
               redesign was meant to remove. -->
          <div class="hidden lg:block relative" aria-hidden="true">
            <div class="relative overflow-hidden rounded-[var(--radius-xl)] border border-border
                        bg-elevated shadow-popover">
              <!-- chrome -->
              <div class="flex items-center gap-2 border-b border-border bg-surface-light px-4 py-2.5">
                <span class="flex gap-1.5">
                  <span class="h-2.5 w-2.5 rounded-full bg-navy-200"></span>
                  <span class="h-2.5 w-2.5 rounded-full bg-navy-200"></span>
                  <span class="h-2.5 w-2.5 rounded-full bg-navy-200"></span>
                </span>
                <span class="ml-2 flex-1 truncate rounded-[var(--radius-sm)] border border-border
                             bg-elevated px-2.5 py-1 text-[0.6875rem] text-content-muted">
                  apnaconverter.com/resume-builder
                </span>
              </div>

              <div class="grid grid-cols-[0.92fr_1.08fr]">
                <!-- editor rail -->
                <div class="space-y-3 border-r border-border bg-surface-light p-4">
                  @for (field of editorFields; track field.label) {
                    <div>
                      <p class="mb-1 text-[0.5625rem] font-bold uppercase tracking-[0.08em] text-content-muted">
                        {{ field.label }}
                      </p>
                      <div class="rounded-[var(--radius-sm)] border border-border bg-elevated px-2 py-1.5">
                        <p class="truncate text-[0.625rem] font-medium text-content-primary">{{ field.value }}</p>
                      </div>
                    </div>
                  }
                  <div class="rounded-[var(--radius-sm)] bg-primary-600 px-2 py-1.5 text-center">
                    <p class="text-[0.625rem] font-bold text-white">Download PDF</p>
                  </div>
                </div>

                <!-- live A4 preview -->
                <div class="bg-sunken p-4">
                  <div class="rounded-[var(--radius-sm)] bg-white p-3.5 shadow-sm ring-1 ring-navy-200">
                    <p class="text-[0.8125rem] font-bold leading-tight text-navy-900">Ananya Rao</p>
                    <p class="mt-0.5 text-[0.5rem] font-semibold uppercase tracking-[0.08em] text-primary-600">
                      Senior Product Designer
                    </p>
                    <div class="mt-2 h-px bg-navy-200"></div>
                    <p class="mt-2 text-[0.46875rem] font-bold uppercase tracking-[0.08em] text-navy-500">Experience</p>
                    <p class="mt-1 text-[0.5rem] font-semibold text-navy-800">Design Lead · Fintech</p>
                    <p class="mt-0.5 text-[0.4375rem] leading-[1.6] text-navy-500">
                      Shipped a redesign that cut onboarding drop-off and set the shared component library.
                    </p>
                    <p class="mt-2.5 text-[0.46875rem] font-bold uppercase tracking-[0.08em] text-navy-500">Skills</p>
                    <div class="mt-1 flex flex-wrap gap-1">
                      @for (skill of previewSkills; track skill) {
                        <span class="rounded bg-primary-50 px-1.5 py-0.5 text-[0.40625rem] font-semibold text-primary-700">
                          {{ skill }}
                        </span>
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ATS score chip -->
            <div class="absolute right-3 -top-5 w-44 rounded-[var(--radius-lg)] border border-border
                        bg-elevated p-3.5 shadow-popover">
              <div class="flex items-center justify-between">
                <p class="text-[0.6875rem] font-medium text-content-muted">Live ATS score</p>
                <span class="badge-success">Strong</span>
              </div>
              <p class="mt-1 text-2xl font-bold leading-none text-content-primary numeric">94</p>
              <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-sunken">
                <div class="h-full w-[94%] rounded-full bg-success-500"></div>
              </div>
            </div>

            <!-- published chip -->
            <div class="absolute left-3 -bottom-5 flex items-center gap-2 rounded-[var(--radius-lg)]
                        border border-border bg-elevated px-3.5 py-2.5 shadow-popover">
              <span class="h-2 w-2 rounded-full bg-success-500"></span>
              <p class="text-[0.6875rem] font-semibold text-content-primary">Portfolio live at /p/you</p>
            </div>
          </div>

        </div>
      </div>
    </section>
  `,
})
export class HeroComponent {
  /** Each claim here is enforced in code: no-signup flow, ATS export, 2h purge. */
  readonly trustPoints = [
    'No credit card required',
    'ATS-optimized PDFs',
    'Files deleted within 2 hours',
  ];

  /** Countable on this site — same rule as the stats strip. */
  readonly proof = [
    { label: 'Tools', value: '38' },
    { label: 'Templates', value: '77' },
    { label: 'To start', value: '₹0' },
  ];

  readonly editorFields = [
    { label: 'Full name', value: 'Ananya Rao' },
    { label: 'Role', value: 'Senior Product Designer' },
    { label: 'Template', value: 'Modern Professional' },
  ];

  readonly previewSkills = ['Figma', 'Design Systems', 'Research'];
}
