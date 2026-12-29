import { Component, ChangeDetectionStrategy, computed, input, signal } from '@angular/core';
import { PortfolioData, getDisplayName } from '../../models/portfolio.model';
import { navTargets } from './theme-helpers';
import { PortfolioAnchorDirective } from './portfolio-anchor.directive';

/**
 * The navigation bar shared by all five templates.
 *
 * Each template passes a `variant` that changes its *shape* (a hairline rule, a
 * filled bar, a centred wordmark) while colour, radius and type come from the
 * `--pf-*` tokens, so the appearance panel still drives it. `navStyle: 'hidden'`
 * is handled by the template, which simply doesn't render this at all.
 *
 * The mobile menu is a real disclosure (button + aria-expanded + a panel that
 * closes on selection), not a CSS-only hover trick, because the published page
 * has to work on a 390px phone with a touch screen.
 */
@Component({
  selector: 'app-site-nav',
  standalone: true,
  imports: [PortfolioAnchorDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <header
      data-pf-nav
      class="sticky top-0 z-40 w-full"
      [style.background]="barBackground()"
      [style.backdrop-filter]="blurred() ? 'blur(14px)' : null"
      [style.-webkit-backdrop-filter]="blurred() ? 'blur(14px)' : null"
      [style.border-bottom]="variant() === 'rule' ? '1px solid var(--pf-border)' : null">

      <nav class="mx-auto flex items-center gap-4 px-5 sm:px-8 h-[64px]"
           [style.max-width]="'var(--pf-max-w)'"
           [class.justify-center]="centred()">

        @if (!centred()) {
          <a [pfAnchor]="'#top'" class="font-semibold tracking-tight shrink-0 truncate max-w-[55vw] sm:max-w-none"
             [style.font-family]="'var(--pf-font-head)'"
             [style.color]="'var(--pf-heading)'"
             [style.font-size]="'1.02rem'">{{ name() }}</a>
          <span class="flex-1"></span>
        }

        <!-- Desktop links -->
        <div class="hidden md:flex items-center gap-1" [class.order-2]="centred()">
          @if (centred()) {
            <a [pfAnchor]="'#top'" class="font-semibold tracking-tight px-3"
               [style.font-family]="'var(--pf-font-head)'" [style.color]="'var(--pf-heading)'">{{ name() }}</a>
          }
          @for (t of targets(); track t.id) {
            <a [pfAnchor]="'#' + t.id"
               class="px-3 py-2 text-[13.5px] font-medium rounded-[var(--pf-radius-sm)] transition-opacity hover:opacity-100 opacity-70"
               [style.color]="'var(--pf-text)'">{{ t.label }}</a>
          }
        </div>

        @if (ctaLabel() && ctaHref()) {
          <a [pfAnchor]="ctaHref()"
             class="hidden md:inline-flex items-center px-4 py-2 text-[13px] font-semibold transition-opacity hover:opacity-90"
             [style.border-radius]="'var(--pf-radius-pill)'"
             [style.background]="'var(--pf-btn-bg)'"
             [style.color]="'var(--pf-btn-fg)'"
             [style.border]="'1px solid var(--pf-btn-border)'">{{ ctaLabel() }}</a>
        }

        <!-- Mobile toggle -->
        @if (targets().length) {
          <button type="button" class="md:hidden ml-auto inline-flex items-center justify-center w-10 h-10 -mr-2"
                  [style.color]="'var(--pf-heading)'"
                  [attr.aria-expanded]="open()"
                  aria-controls="pf-mobile-nav"
                  [attr.aria-label]="open() ? 'Close menu' : 'Open menu'"
                  (click)="open.set(!open())">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
              @if (open()) { <path d="M6 6l12 12M18 6L6 18"/> } @else { <path d="M4 7h16M4 12h16M4 17h16"/> }
            </svg>
          </button>
        }
      </nav>

      @if (open()) {
        <div id="pf-mobile-nav" class="md:hidden px-5 pb-4"
             [style.border-top]="'1px solid var(--pf-border)'"
             [style.background]="'var(--pf-bg)'">
          <div class="flex flex-col py-2">
            @for (t of targets(); track t.id) {
              <a [pfAnchor]="'#' + t.id" (click)="open.set(false)"
                 class="py-3 text-[15px] font-medium"
                 [style.color]="'var(--pf-text)'"
                 [style.border-bottom]="'1px solid var(--pf-border)'">{{ t.label }}</a>
            }
            @if (ctaLabel() && ctaHref()) {
              <a [pfAnchor]="ctaHref()" (click)="open.set(false)"
                 class="mt-4 inline-flex items-center justify-center px-4 py-3 text-sm font-semibold"
                 [style.border-radius]="'var(--pf-radius-pill)'"
                 [style.background]="'var(--pf-btn-bg)'"
                 [style.color]="'var(--pf-btn-fg)'"
                 [style.border]="'1px solid var(--pf-btn-border)'">{{ ctaLabel() }}</a>
            }
          </div>
        </div>
      }
    </header>
  `,
})
export class SiteNavComponent {
  readonly portfolio = input.required<PortfolioData>();
  /** `rule` = hairline border, `solid` = filled bar, `centered` = wordmark in the middle. */
  readonly variant = input<'rule' | 'solid' | 'centered'>('rule');
  readonly ctaLabel = input<string>('');
  /** Empty means "no destination" — the CTA is then not rendered at all,
   *  rather than becoming a link to nowhere. */
  readonly ctaHref = input<string>('');

  readonly open = signal(false);

  readonly name = computed(() => getDisplayName(this.portfolio()));
  readonly targets = computed(() => navTargets(this.portfolio()));
  readonly centred = computed(() => this.variant() === 'centered');
  readonly blurred = computed(() => this.variant() !== 'solid');

  barBackground(): string {
    if (this.variant() === 'solid') return 'var(--pf-surface)';
    // A translucent page colour keeps the sticky bar readable over content
    // while still reading as part of the page rather than a floating chrome.
    return 'color-mix(in srgb, var(--pf-bg) 86%, transparent)';
  }
}
