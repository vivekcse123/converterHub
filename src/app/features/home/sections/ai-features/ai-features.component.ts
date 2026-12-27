import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

interface AiFeatureCard {
  title: string;
  desc: string;
  route: string;
  queryParams?: Record<string, string>;
}

/**
 * AI capabilities.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * Previously a 3-up card grid on a violet gradient wash — the fifth card
 * grid on the page, and the gradient was the only thing distinguishing it.
 * The section's job is to show that AI is *inside* the builder rather than a
 * separate product, so it now leads with a small rendering of the actual
 * rewrite interaction (weak bullet in, achievement-driven bullet out) and
 * lists the capabilities beside it as plain rows.
 *
 * The before/after bullet text is illustrative of the feature's behaviour.
 * It is not a customer quote and must not be presented as one.
 */
@Component({
  selector: 'app-ai-features',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lp-section lp-band">
      <div class="container-app">
        <div class="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">

          <!-- ── Demo panel ─────────────────────────────────────────── -->
          <div class="order-2 lg:order-1">
            <div class="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-surface-light">
              <div class="flex items-center justify-between border-b border-border px-4 py-3">
                <p class="text-[0.8125rem] font-semibold text-content-primary">AI rewrite</p>
                <span class="badge-primary">Experience bullet</span>
              </div>

              <div class="space-y-3 p-4">
                <div>
                  <p class="mb-1.5 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-content-muted">
                    Your draft
                  </p>
                  <div class="rounded-[var(--radius-md)] border border-border bg-elevated px-3 py-2.5">
                    <p class="text-[0.8125rem] leading-relaxed text-content-secondary">
                      Worked on the onboarding flow and helped the design team.
                    </p>
                  </div>
                </div>

                <div class="flex items-center gap-2 pl-1" aria-hidden="true">
                  <svg class="h-4 w-4 text-primary-600 dark:text-primary-400" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M12 5v14M5 12l7 7 7-7"/>
                  </svg>
                  <span class="h-px flex-1 bg-border"></span>
                </div>

                <div>
                  <p class="mb-1.5 text-[0.625rem] font-bold uppercase tracking-[0.08em] text-primary-600 dark:text-primary-400">
                    AI suggestion
                  </p>
                  <div class="rounded-[var(--radius-md)] border border-primary-200 bg-primary-50 px-3 py-2.5
                              dark:border-primary-800/70 dark:bg-primary-950/40">
                    <p class="text-[0.8125rem] leading-relaxed text-content-primary">
                      Redesigned the onboarding flow with the design team, cutting first-week
                      drop-off and shipping a reusable component library.
                    </p>
                  </div>
                </div>

                <div class="flex items-center justify-between border-t border-border pt-3">
                  <span class="inline-flex items-center gap-1.5 text-[0.75rem] font-medium text-success-fg">
                    <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                    </svg>
                    ATS score +6
                  </span>
                  <span class="text-[0.75rem] text-content-muted">Keep · Regenerate · Undo</span>
                </div>
              </div>
            </div>
          </div>

          <!-- ── Capability list ────────────────────────────────────── -->
          <div class="order-1 lg:order-2">
            <p class="eyebrow mb-3">AI features</p>
            <h2 class="display-2">Let AI handle the blank page.</h2>
            <p class="section-subtitle mt-4">
              Built into the resume and cover letter builder — no separate app, no extra sign-up.
            </p>

            <ul class="mt-8">
              @for (f of features; track f.title) {
                <li>
                  <a [routerLink]="f.route" [queryParams]="f.queryParams ?? null"
                     class="group flex items-start gap-3 border-b border-border py-3.5
                            transition-colors duration-fast hover:border-primary-300">
                    <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" aria-hidden="true"></span>
                    <span class="min-w-0 flex-1">
                      <span class="block text-[0.9375rem] font-semibold text-content-primary">{{ f.title }}</span>
                      <span class="mt-0.5 block text-[0.8125rem] leading-relaxed text-content-secondary">{{ f.desc }}</span>
                    </span>
                    <svg class="mt-1 h-4 w-4 shrink-0 text-content-muted transition-transform duration-base
                                group-hover:translate-x-0.5 group-hover:text-primary-600"
                         viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/>
                    </svg>
                  </a>
                </li>
              }
            </ul>
          </div>

        </div>
      </div>
    </section>
  `,
})
export class AiFeaturesComponent {
  readonly features: AiFeatureCard[] = [
    { title: 'AI Resume Writer', desc: 'Generate a polished professional summary from a few bullet points.', route: '/resume-builder', queryParams: { ai: 'writer' } },
    { title: 'AI Resume Improvement', desc: 'Rewrite weak bullet points into achievement-driven statements.', route: '/resume-builder', queryParams: { ai: 'improve' } },
    { title: 'AI Cover Letter', desc: 'Draft a tailored cover letter from your resume in seconds.', route: '/resume-builder/cover-letter' },
    { title: 'AI Summary', desc: 'Condense your experience into a sharp, recruiter-ready summary.', route: '/resume-builder' },
    { title: 'AI Skills Generator', desc: 'Suggest relevant skills based on your role and industry.', route: '/resume-builder' },
  ];
}
