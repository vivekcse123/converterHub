import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import type { IconName } from '../../../../shared/data/icon-paths.data';

interface Fact {
  value: string;
  label: string;
  detail: string;
  icon: IconName;
  route: string;
}

/**
 * Product facts strip.
 *
 * This section previously animated six invented metrics — "2,500+ Users",
 * "18,000+ Files Converted", "12,000+ Resumes Created", "600+ Portfolios
 * Built", "6+ Countries", "94% Success Rate". None were measured and none
 * could be checked, so they have been replaced with figures a visitor can
 * verify on the site itself: every number below is either a count of what
 * ships in the product (read off the TOOLS and template registries) or a
 * policy we actually enforce in code.
 *
 * Keep it that way — if a figure here can't be traced to the codebase or to
 * a documented policy, it does not belong on this page.
 */
@Component({
  selector: 'app-stats',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lp-band-dark py-14 sm:py-16">
      <div class="container-app">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-xl">
            <p class="eyebrow mb-3 text-navy-400">What you actually get</p>
            <h2 class="text-[1.75rem] font-bold leading-tight tracking-[-0.02em] text-white sm:text-[2rem]">
              Numbers you can check yourself
            </h2>
          </div>
          <p class="max-w-md text-[0.9375rem] leading-relaxed text-navy-300">
            No vanity metrics. Every figure below is something you can confirm on this
            site in under a minute.
          </p>
        </div>

        <ul class="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)]
                   border border-white/10 bg-white/10 lg:grid-cols-4">
          @for (f of facts; track f.label) {
            <li class="bg-navy-900 dark:bg-navy-950">
              <a [routerLink]="f.route"
                 class="group flex h-full flex-col p-5 transition-colors duration-fast
                        hover:bg-white/[0.04] focus:outline-none focus-visible:bg-white/[0.06]">
                <span class="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)]
                             bg-white/10 text-primary-300">
                  <app-icon [name]="f.icon" [size]="16" />
                </span>
                <p class="mt-4 text-[2rem] font-bold leading-none tracking-[-0.02em] text-white numeric">{{ f.value }}</p>
                <p class="mt-2 text-[0.8125rem] font-medium text-navy-100 transition-colors group-hover:text-primary-300">
                  {{ f.label }}
                </p>
                <p class="mt-1.5 text-xs leading-relaxed text-navy-400">{{ f.detail }}</p>
              </a>
            </li>
          }
        </ul>
      </div>
    </section>
  `,
})
export class StatsComponent {
  /** Each value is traceable: see the note on this component. */
  readonly facts: Fact[] = [
    {
      value: '38',
      label: 'Tools, all free',
      detail: 'Counted from the tools registry — browse every one of them.',
      icon: 'layout-grid',
      route: '/tools',
    },
    {
      value: '77',
      label: 'Resume templates',
      detail: '55 free and 22 premium, each with a live preview.',
      icon: 'file-text',
      route: '/resume-templates',
    },
    {
      value: '2 hrs',
      label: 'Then files are deleted',
      detail: 'Uploads and results are purged automatically on a schedule.',
      icon: 'shield-check',
      route: '/privacy-policy',
    },
    {
      value: '₹0',
      label: 'To start, no card',
      detail: 'Convert, build and download without an account.',
      icon: 'check-circle',
      route: '/pricing',
    },
  ];
}
