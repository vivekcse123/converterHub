import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { SubscriptionService } from '../../services/subscription.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CouponFieldComponent } from '../../../../shared/components/coupon-field/coupon-field.component';
import {
  PLAN_PRICES, PORTFOLIO_PLAN, FEATURE_TABLE, FREE_PLAN_BULLETS,
  PRO_FULL_LIST, YEARLY_EXTRA, PORTFOLIO_PLAN_BULLETS,
} from '../../data/plan-features';

@Component({
  selector: 'app-resume-pricing',
  standalone: true,
  imports: [CommonModule, RouterLink, CouponFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-screen bg-surface-light">

      <!-- Hero. Navy band with the same hairline grid as the homepage hero
           and closing CTA, so the three "anchor" moments on the site share
           one treatment instead of three different background styles. -->
      <section class="relative overflow-hidden bg-navy-900 dark:bg-navy-950">
        <div class="pointer-events-none absolute inset-0 bg-pattern-grid bg-[length:64px_64px] opacity-[0.07]
                    [mask-image:radial-gradient(ellipse_70%_70%_at_50%_40%,#000_30%,transparent_100%)]
                    [-webkit-mask-image:radial-gradient(ellipse_70%_70%_at_50%_40%,#000_30%,transparent_100%)]"
             aria-hidden="true"></div>

        <div class="container-app relative mx-auto max-w-3xl py-16 text-center sm:py-20">
          <span class="inline-flex items-center rounded-full border border-white/15 bg-white/10 px-3 py-1
                       text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-primary-300">
            India's complete career platform
          </span>
          <h1 class="mt-6 text-[2rem] font-bold leading-[1.1] tracking-[-0.025em] text-white sm:text-[2.75rem]">
            Everything in one plan, at an Indian price.
          </h1>
          <p class="mx-auto mt-5 max-w-2xl text-[0.9375rem] leading-relaxed text-navy-300 sm:text-base">
            Resume builder · Cover letters · Portfolio · Job tracker · AI assistant · Premium
            templates. The full platform for ₹299 a year - about ₹25 a month.
          </p>

          <div class="mt-8 inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-2
                      rounded-[var(--radius-lg)] border border-white/15 bg-white/[0.07] px-5 py-3 text-[0.8125rem]">
            <span class="font-semibold text-white">Pro from <strong class="text-primary-300">{{ prices.yearly.display }}/year</strong></span>
            <span class="text-navy-500">·</span>
            <span class="text-navy-300">Cancel anytime · No auto-renew surprises</span>
          </div>
        </div>
      </section>

      <div class="container-app pb-14 max-w-5xl mx-auto">

        <!-- Why upgrade - 4 value cards -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-14" style="margin-top: 10px">
          @for (v of whyCards; track v.title) {
            <div class="card p-5 text-center transition-colors hover:border-primary-300">
              <div class="mx-auto mb-3 h-9 w-9 text-primary-600 dark:text-primary-400" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" class="w-full h-full">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" [attr.d]="v.svgPath"/>
                </svg>
              </div>
              <p class="mb-1.5 text-[0.8125rem] font-semibold leading-tight text-content-primary">{{ v.title }}</p>
              <p class="text-xs leading-relaxed text-content-secondary">{{ v.desc }}</p>
            </div>
          }
        </div>

        <!-- Plans grid -->
        <div class="grid grid-cols-1 gap-4 mb-14 sm:grid-cols-2 lg:grid-cols-4">

          <!-- Free -->
          <div class="card relative flex flex-col p-6">
            <div class="mb-5">
              <p class="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1">Free</p>
              <p class="text-[2.25rem] font-bold tracking-[-0.025em] text-content-primary numeric">₹0</p>
              <p class="mt-1 text-xs text-content-muted">Forever free · No card needed</p>
            </div>
            <ul class="space-y-2 text-[13px] flex-1 mb-6">
              @for (f of freeBullets; track f.text) {
                <li class="flex items-center gap-1.5">
                  <svg class="mt-0.5 h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       stroke-width="3" aria-hidden="true"
                       [class]="f.ok ? 'text-success-fg' : 'text-content-muted'">
                    <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="f.ok ? 'M5 13l4 4L19 7' : 'M6 6l12 12M18 6L6 18'"/>
                  </svg>
                  <span [class]="f.ok ? 'text-content-primary' : 'text-content-muted'">{{ f.text }}</span>
                </li>
              }
            </ul>
            <a routerLink="/resume-builder" class="btn-secondary btn-sm w-full">
              Start Free
            </a>
          </div>

          <!-- Monthly -->
          <div class="card relative flex flex-col p-6"
               [class.border-success-500]="auth.isPro() && auth.currentPlan() === 'monthly'">
            <div class="mb-5">
              <p class="text-[11px] font-bold uppercase tracking-widest mb-1"
                 [class]="(auth.isPro() && auth.currentPlan() === 'monthly') ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary-600 dark:text-primary-400'">Monthly</p>
              <p class="text-[2.25rem] font-bold tracking-[-0.025em] text-content-primary numeric">{{ prices.monthly.display }} <span class="text-sm font-normal text-content-muted">{{ prices.monthly.period }}</span></p>
              <p class="mt-1 text-xs text-content-muted">{{ prices.monthly.billedAs }} · {{ prices.monthly.tagline }}</p>
            </div>
            <ul class="space-y-2 text-[13px] flex-1 mb-6">
              @for (f of proList; track f) {
                <li class="flex items-start gap-1.5">
                  <svg class="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-fg" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" stroke-width="3" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                  </svg>
                  <span class="text-content-secondary">{{ f }}</span>
                </li>
              }
            </ul>
            @if (auth.isPro() && auth.currentPlan() === 'monthly') {
              <div class="rounded-[var(--radius-md)] border border-success-200 bg-success-50 py-2.5 text-center text-xs font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-950/40 dark:text-success-300">Current Plan ✓</div>
            } @else if (auth.currentPlan() === 'yearly' || auth.currentPlan() === 'lifetime') {
              <div class="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-border-strong py-2.5 text-center text-xs text-content-muted">
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                Higher plan active
              </div>
            } @else {
              <button class="btn-primary btn-sm w-full"
                      [disabled]="loading() === 'monthly'" (click)="subscribe('monthly')">
                {{ loading() === 'monthly' ? 'Opening...' : 'Get Monthly Plan' }}
              </button>
            }
          </div>

          <!-- Yearly (most popular) -->
          <div class="card relative flex flex-col border-primary-500 p-6 ring-1 ring-primary-500 lg:-mt-3 lg:mb-[-0.75rem] lg:pt-9">
            <div class="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span class="inline-flex items-center gap-1 bg-primary-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm tracking-wide">
                <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                BEST VALUE - SAVE 49%
              </span>
            </div>
            <div class="mb-5 mt-2">
              <p class="text-[11px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-widest mb-1">Yearly</p>
              <p class="text-[2.25rem] font-bold tracking-[-0.025em] text-content-primary numeric">{{ prices.yearly.display }} <span class="text-sm font-normal text-content-muted">{{ prices.yearly.period }}</span></p>
              <p class="mt-1 text-xs font-semibold text-primary-600 dark:text-primary-400">{{ prices.yearly.tagline }}</p>
              <p class="text-xs text-content-muted">{{ prices.yearly.billedAs }}</p>
            </div>
            <ul class="space-y-2 text-[13px] flex-1 mb-6">
              @for (f of yearlyExtra; track f) {
                <li class="flex items-start gap-1.5">
                  <svg class="mt-0.5 h-3.5 w-3.5 shrink-0 text-success-fg" viewBox="0 0 24 24" fill="none"
                       stroke="currentColor" stroke-width="3" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                  </svg>
                  <span class="text-content-secondary">{{ f }}</span>
                </li>
              }
            </ul>
            @if (auth.currentPlan() === 'yearly') {
              <div class="rounded-[var(--radius-md)] border border-success-200 bg-success-50 py-2.5 text-center text-xs font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-950/40 dark:text-success-300">Current Plan ✓</div>
            } @else if (auth.currentPlan() === 'lifetime') {
              <div class="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-border-strong py-2.5 text-center text-xs text-content-muted">
                <svg class="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                Lifetime plan active
              </div>
            } @else if (auth.currentPlan() === 'monthly') {
              <button class="btn-primary btn-sm w-full"
                      [disabled]="loading() === 'yearly'" (click)="subscribe('yearly')">
                {{ loading() === 'yearly' ? 'Opening...' : 'Switch to Yearly Billing' }}
              </button>
            } @else {
              <button class="btn-primary btn-sm w-full"
                      [disabled]="loading() === 'yearly'" (click)="subscribe('yearly')">
                {{ loading() === 'yearly' ? 'Opening...' : 'Get Yearly Plan' }}
              </button>
            }
          </div>

          <!-- ── Portfolio Only ──────────────────────────────────────────
               A PARTIAL plan, and the card has to read as one. It sits last
               and unstyled-as-featured on purpose: the Complete plans are the
               main offer, and this one exists for people who only want the
               portfolio templates. Everything the free tier already gives is
               listed under "Already free", never as a paid benefit. -->
          <div class="card relative flex flex-col p-6"
               [class.border-success-500]="auth.currentPlan() === 'portfolio_yearly'">
            <div class="mb-5">
              <p class="text-[11px] font-bold uppercase tracking-widest mb-1 text-content-secondary">
                Portfolio Only
              </p>
              <p class="text-[2.25rem] font-bold tracking-[-0.025em] text-content-primary numeric">
                {{ portfolioPrice.display }}<span class="text-base font-semibold text-content-muted">{{ portfolioPrice.period }}</span>
              </p>
              <p class="mt-1 text-xs text-content-muted">{{ portfolioPrice.billedAs }}</p>
            </div>

            <ul class="space-y-2 text-[13px] flex-1 mb-4">
              @for (f of portfolioBullets; track f.text) {
                <li class="flex items-start gap-1.5">
                  <svg class="mt-0.5 h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                       stroke-width="3" aria-hidden="true"
                       [class]="f.ok ? 'text-success-fg' : 'text-content-muted'">
                    <path stroke-linecap="round" stroke-linejoin="round"
                          [attr.d]="f.ok ? 'M5 13l4 4L19 7' : 'M6 6l12 12M18 6L6 18'"/>
                  </svg>
                  <span [class]="f.ok ? 'text-content-primary' : 'text-content-muted'">{{ f.text }}</span>
                </li>
              }
            </ul>

            <p class="mb-4 rounded-[var(--radius-sm)] bg-surface-light px-3 py-2 text-[11.5px] leading-relaxed text-content-muted">
              Building and publishing a portfolio, your public URL and the 2 free
              templates are <strong class="text-content-secondary">already free</strong> —
              this plan adds the 3 premium designs.
            </p>

            @if (auth.isPro()) {
              <div class="btn-secondary btn-sm w-full justify-center cursor-default opacity-70">
                Included in your plan
              </div>
            } @else if (auth.currentPlan() === 'portfolio_yearly') {
              <div class="inline-flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-sm)]
                          bg-success-50 px-3 py-2 text-[13px] font-semibold text-success-700
                          dark:bg-success-950/50 dark:text-success-300">
                Portfolio plan active
              </div>
            } @else {
              <!-- Coupons apply to Portfolio Only because it is a one-time
                   order whose amount this server sets. Monthly and Yearly
                   bill through immutable Razorpay plans, so a discount there
                   needs a Razorpay Offer rather than a different amount. -->
              <div class="mb-3">
                <app-coupon-field plan="portfolio_yearly"
                                  [disabled]="loading() === 'portfolio'"
                                  (codeChange)="portfolioCoupon.set($event)" />
              </div>
              <button class="btn-secondary btn-sm w-full"
                      [disabled]="loading() === 'portfolio'" (click)="buyPortfolio()">
                {{ loading() === 'portfolio' ? 'Opening...' : 'Get Portfolio Plan' }}
              </button>
            }
          </div>

        </div>

        <!-- Full feature comparison -->
        <div class="max-w-3xl mx-auto mb-14">
          <h2 class="heading-1 mb-2 text-center">Free vs Pro - Full Comparison</h2>
          <p class="mb-8 text-center text-sm text-content-muted">Every listed feature is live and fully implemented - no fake checkmarks.</p>
          <div class="overflow-hidden rounded-[var(--radius-lg)] border border-border">
            <div class="grid grid-cols-3 text-center text-xs font-semibold">
              <div class="bg-surface-light px-4 py-3 text-left text-content-muted">Feature</div>
              <div class="bg-surface-light px-4 py-3 text-content-muted">Free</div>
              <div class="bg-navy-900 px-4 py-3 text-white dark:bg-navy-800">Pro</div>
            </div>
            @for (row of featureTable; track $index) {
              @if (row.section) {
                <div class="col-span-3 border-t border-border bg-sunken px-4 py-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-content-muted">{{ row.section }}</div>
              } @else {
                <div class="grid grid-cols-3 border-t border-border-subtle text-xs">
                  <div class="px-4 py-3 font-medium text-content-primary">{{ row.label }}</div>
                  <div class="px-4 py-3 text-center" [class]="row.freeOk ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300 dark:text-slate-600'">{{ row.freeVal }}</div>
                  <div class="bg-primary-50/60 px-4 py-3 text-center font-semibold dark:bg-primary-950/30" [class]="row.proOk ? 'text-primary-700 dark:text-primary-300' : 'text-slate-400'">{{ row.proVal }}</div>
                </div>
              }
            }
          </div>
        </div>

        <!-- Limits, renewal and cancellation.
             Required because the plans carry real per-day caps (enforced in
             ai.controller.js / atsChecker.controller.js against
             SUBSCRIPTION_PLANS) that the page previously did not mention at
             all, and because "what happens when I hit the cap" and "how does
             renewal work" are the two questions a paid plan has to answer
             before someone enters card details. -->
        <div class="mx-auto mb-14 max-w-3xl">
          <h2 class="heading-1 mb-2 text-center">Limits, renewal and cancellation</h2>
          <p class="mb-8 text-center text-sm text-content-muted">
            The exact numbers the product enforces. No asterisks.
          </p>

          <div class="grid gap-3 sm:grid-cols-3">
            @for (c of transparency; track c.title) {
              <div class="card p-5">
                <h3 class="heading-3">{{ c.title }}</h3>
                <p class="mt-2 text-[0.8125rem] leading-relaxed text-content-secondary">{{ c.body }}</p>
              </div>
            }
          </div>

          <div class="mt-4 rounded-[var(--radius-lg)] border border-border bg-surface-light p-5">
            <h3 class="heading-3">What is never capped</h3>
            <p class="mt-2 text-[0.8125rem] leading-relaxed text-content-secondary">
              Saved resumes, PDF and Word downloads, and template access carry no per-plan
              limit on either Free or Pro. Downloads share one abuse guard of 10 requests
              per 10 minutes, applied identically to both plans. It is not a plan
              difference and it resets on its own.
            </p>
          </div>
        </div>

        <!-- FAQ -->
        <div class="max-w-2xl mx-auto mb-14">
          <h2 class="heading-2 mb-8 text-center">Frequently Asked Questions</h2>
          <div class="space-y-3">
            @for (faq of faqs; track faq.q) {
              <details class="group overflow-hidden rounded-[var(--radius-md)] border border-border bg-elevated">
                <summary class="flex cursor-pointer select-none list-none items-center justify-between px-5 py-4 text-sm font-semibold text-content-primary transition-colors hover:bg-surface-light">
                  {{ faq.q }}
                  <svg class="ml-3 h-4 w-4 shrink-0 text-content-muted transition-transform duration-base group-open:rotate-180"
                       viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
                  </svg>
                </summary>
                <div class="px-5 pb-4 text-sm text-slate-500 dark:text-slate-400 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">{{ faq.a }}</div>
              </details>
            }
          </div>
        </div>

        <!-- Final CTA -->
        <div class="max-w-2xl mx-auto text-center bg-gradient-to-br from-violet-600 to-indigo-700 rounded-2xl p-10 text-white">
          <div class="w-14 h-14 mx-auto mb-4 bg-white/20 rounded-2xl flex items-center justify-center" aria-hidden="true">
            <svg class="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <h2 class="text-2xl font-extrabold mb-3">Start Your Career Journey Today</h2>
          <p class="text-violet-200 mb-2 text-sm">Complete career platform · from {{ prices.monthly.display }}/month · Cancel anytime</p>
          <p class="text-violet-300 mb-8 text-xs">Cancel anytime · Secure checkout via Razorpay</p>
          <div class="flex flex-col sm:flex-row gap-3 justify-center">
            <button class="px-7 py-3 rounded-xl bg-white text-primary-700 font-bold text-sm hover:bg-primary-50 transition shadow-lg"
                    (click)="subscribe('yearly')">
              Get Pro Yearly - {{ prices.yearly.display }}{{ prices.yearly.period }}
            </button>
            <a routerLink="/resume-builder" class="px-7 py-3 rounded-xl bg-white/10 border border-white/20 text-white font-semibold text-sm hover:bg-white/20 transition">
              Start Free →
            </a>
          </div>
        </div>

      </div>
    </div>
  `,
})
export class ResumePricingComponent implements OnInit {
  readonly auth    = inject(AuthService);
  readonly subs    = inject(SubscriptionService);
  readonly router  = inject(Router);
  /** Coupon code the customer applied, or null. Sent to order creation;
   *  the server re-validates and re-prices it there. */
  readonly portfolioCoupon = signal<string | null>(null);

  readonly loading = signal<'monthly' | 'yearly' | 'portfolio' | null>(null);

  readonly prices           = PLAN_PRICES;
  readonly portfolioPrice   = PORTFOLIO_PLAN;
  readonly portfolioBullets = PORTFOLIO_PLAN_BULLETS;
  readonly freeBullets  = FREE_PLAN_BULLETS;
  readonly proList      = PRO_FULL_LIST;
  readonly yearlyExtra  = YEARLY_EXTRA;
  readonly featureTable = FEATURE_TABLE;

  async ngOnInit() {
    if (this.auth.isLoggedIn()) await this.subs.getStatus();
  }

  async subscribe(plan: 'monthly' | 'yearly') {
    if (!this.auth.isLoggedIn()) {
      sessionStorage.setItem('pendingUpgrade', plan);
      this.router.navigate(['/login']);
      return;
    }
    this.loading.set(plan);
    const ok = await this.subs.subscribe(plan);
    this.loading.set(null);
    if (ok) this.router.navigate(['/resume-builder']);
  }

  /**
   * Buys Portfolio Only and sends the customer to the portfolio builder —
   * not to /resume-builder, which is where `subscribe()` goes. This plan buys
   * nothing in the resume builder, so landing them there would show them a
   * product they still cannot use.
   */
  async buyPortfolio() {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/login'], {
        queryParams: { returnUrl: '/pricing' },
      });
      return;
    }
    this.loading.set('portfolio');
    const ok = await this.subs.buyPortfolioPlan(this.portfolioCoupon());
    this.loading.set(null);
    if (ok) this.router.navigate(['/portfolio/templates']);
  }

  readonly whyCards = [
    { svgPath: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z', title: 'One flat price',       desc: 'Every Pro feature is in every paid plan. No add-ons, no per-template fees, no upsells.' },
    { svgPath: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2', title: 'AI Writing Assistant', desc: 'Rewrite bullets, generate summaries, surface recruiter keywords - built right in.' },
    { svgPath: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636', title: 'Zero Watermark',        desc: 'Download clean PDFs every time. No ApnaConverter branding. Professional output.' },
    { svgPath: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', title: 'Career tools included', desc: 'Resume · Cover Letter · Portfolio · Biodata · File converters, all in one plan.' },
  ];

  /** Every figure here is traced to enforcement, not to marketing copy:
   *  caps -> SUBSCRIPTION_PLANS in backend config/constants.js; the daily
   *  rollover -> utils/usageWindow.js; cancellation -> subscription
   *  .controller.js cancel(), which sets cancelAtPeriodEnd rather than
   *  revoking immediately. */
  readonly transparency = [
    {
      title: 'Daily caps',
      body: 'Free: 3 AI requests and 2 ATS scans per day. Pro: 50 AI requests and 20 ATS scans per day. Counters roll over at midnight UTC.',
    },
    {
      title: 'Reaching a cap',
      body: 'The feature returns a clear message and becomes available again at the next rollover. Nothing you have already created is touched, and the rest of the product keeps working.',
    },
    {
      title: 'Renewal & cancelling',
      body: 'Monthly renews every month at ₹49 and Yearly renews once a year at ₹299, automatically, until cancelled. Cancelling keeps Pro until the end of the period you already paid for; it is not cut off immediately. Portfolio Only does NOT auto-renew: it is one payment of ₹149 for 12 months and then simply stops, so there is nothing to cancel.',
    },
  ];

  readonly faqs = [
    { q: 'What happens when I hit a daily limit?', a: 'AI requests and ATS scans are capped per day: 3 and 2 on Free, 50 and 20 on Pro. When you reach the cap the feature returns a clear message and becomes available again after midnight UTC. Nothing you have already created is affected, and saved resumes, downloads and templates are never capped.' },
    { q: 'Can I preview premium templates before upgrading?', a: 'Yes - click any template and see a live preview with your own resume data. You only need to upgrade to download the watermark-free PDF.' },
    { q: "Monthly vs Yearly - what's different?", a: 'The Pro features are identical; only the price and the billing rhythm differ. Monthly is ₹49 every month, which is 12 × ₹49 = ₹588 over a year. Yearly is ₹299 charged once. So Yearly saves you ₹289 across a full year - about 49%, or roughly ₹25 a month - and leaves you one renewal to deal with instead of twelve. Monthly is worth it only if you want to stop after a month or two.' },
    { q: 'What exactly does the ₹149 Portfolio Only plan include?', a: 'It unlocks the three premium portfolio templates — Executive Pro, Developer Studio and Freelancer Studio — for 12 months. It does not include anything from the resume builder: no premium resume templates, no cover letter builder, no job tracker, and the free daily AI and ATS limits still apply. Building and publishing a portfolio, your public apnaconverter.com/p/ URL and the two free portfolio templates are free for everyone and are not part of what you are paying for here. At ₹149 it is worth comparing against Yearly at ₹299, which includes these templates plus the entire resume builder.' },
    { q: 'Does the Portfolio Only plan renew automatically?', a: 'No. It is a single payment covering 12 months. Nothing is charged again and there is no mandate on your card, so there is nothing to cancel — when the 12 months are up the premium templates lock again and you can buy another year if you want one. Your portfolio itself stays published either way, on one of the two free templates.' },
    { q: 'I have Monthly or Yearly Pro — do I need the Portfolio plan?', a: 'No. Every Complete plan already includes all five portfolio templates, so buying Portfolio Only on top would get you nothing. The checkout blocks it rather than taking the payment.' },
    { q: 'Can I cancel anytime?', a: 'Yes - cancel from your dashboard at any time. You keep Pro access until your billing period ends. No questions asked.' },
    { q: 'What payment methods are accepted?', a: 'UPI, credit/debit cards, net banking, and all major wallets via Razorpay - India\'s most trusted payment gateway.' },
    { q: 'Do I get new templates automatically?', a: 'Yes. Pro subscribers instantly get every new template we release - no extra charges, ever.' },
    { q: 'Is there a student discount?', a: 'The pricing is already student-friendly at ₹299/year - about ₹25 a month. If you need a further discount, contact us at support@apnaconverter.com.' },
  ];
}
