import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Closing call to action.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * The band is navy rather than a violet-washed slate, and the blurred blob
 * behind the headline is replaced with the same hairline grid used in the
 * hero — so the page opens and closes on the same device instead of on two
 * unrelated background treatments. The secondary button no longer carries a
 * bespoke 2px border; it uses the shared button system on a dark surface.
 */
@Component({
  selector: 'app-final-cta',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="relative overflow-hidden bg-navy-900 dark:bg-navy-950">
      <div class="pointer-events-none absolute inset-0 bg-pattern-grid bg-[length:64px_64px] opacity-[0.07]
                  [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_30%,transparent_100%)]
                  [-webkit-mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_30%,transparent_100%)]"
           aria-hidden="true"></div>
      <div class="pointer-events-none absolute left-1/2 top-1/2 h-[22rem] w-[44rem] -translate-x-1/2
                  -translate-y-1/2 rounded-full bg-primary-600/20 blur-3xl"
           aria-hidden="true"></div>

      <div class="container-app relative py-16 sm:py-24">
        <div class="mx-auto max-w-2xl text-center">
          <h2 class="text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] text-white sm:text-[2.75rem]">
            Everything you need to build your career.
          </h2>
          <p class="mt-5 text-base leading-relaxed text-navy-300">
            Free to start. No credit card. ATS-optimized PDFs in minutes.
          </p>
          <div class="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <a routerLink="/resume-builder" class="btn-primary btn-lg">Start free</a>
            <a routerLink="/tools"
               class="btn btn-lg border border-white/20 bg-white/5 text-white
                      hover:border-white/35 hover:bg-white/10">
              Explore products
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class FinalCtaComponent {}
