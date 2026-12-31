import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ApiService } from '../../../core/services/api.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PLAN_PRICES, PORTFOLIO_PLAN } from '../data/plan-features';

/**
 * Plans that can still be PURCHASED. Lifetime was withdrawn from sale on
 * 2026-12-27 and is deliberately absent, so no caller can open a lifetime
 * checkout. It is NOT gone from the product: AuthService.currentPlan() still
 * returns 'lifetime' for existing holders and the server still grants them
 * permanent Pro — see backend utils/entitlement.js.
 */
export type SubscriptionPlan = 'monthly' | 'yearly';

export interface SubscriptionStatus {
  isPro:               boolean;
  isPremium:           boolean;
  plan:                string;
  status:              string;
  startedAt:           string | null;
  currentPeriodEnd:    string | null;
  cancelAtPeriodEnd:   boolean;
  daysRemaining:       number;   // -1 means lifetime (never expires)
  resumeCount:         number;
  totalDownloads:      number;
  canPurchaseMonthly:  boolean;
  canPurchaseYearly:   boolean;
  /** Always false since Lifetime was withdrawn from sale. Kept because the
   *  server still returns it; no UI should offer a Lifetime purchase. */
  canPurchaseLifetime: boolean;

  // ── Portfolio Only (₹149/yr), added 2026-12-30 ──────────────────────────
  /** True when the caller may buy Portfolio Only: not already Complete, and
   *  not already inside a paid Portfolio Only period. */
  canPurchasePortfolio?: boolean;
  /** True when the caller's CURRENT plan is Portfolio Only. */
  isPortfolioOnly?:      boolean;
  /**
   * Capability keys the server currently grants.
   *
   * Gate partial-plan features on this, NOT on `isPro`. A Portfolio Only
   * customer has isPro === false but does hold 'portfolio.premiumTemplates',
   * so an isPro check would hide the templates they just paid for.
   */
  capabilities?:         string[];
  /** Whether the plan renews by itself. Portfolio Only does NOT — it is a
   *  one-time 12-month order, and no UI may imply otherwise. */
  autoRenews?:           boolean;
  isExpired?:            boolean;
}

/** Capability keys, mirroring CAP in backend config/plans.js. */
export const CAPABILITY = {
  PORTFOLIO_PREMIUM_TEMPLATES: 'portfolio.premiumTemplates',
  RESUME_PREMIUM_TEMPLATES:    'resume.premiumTemplates',
  COVER_LETTER:                'coverLetter',
  JOB_TRACKER:                 'jobTracker',
  PRO_QUOTAS:                  'proQuotas',
} as const;

@Injectable({ providedIn: 'root' })
export class SubscriptionService {
  private readonly auth       = inject(AuthService);
  private readonly api        = inject(ApiService);
  private readonly notify     = inject(NotificationService);
  private readonly platformId = inject(PLATFORM_ID);

  readonly subStatus = signal<SubscriptionStatus | null>(null);

  isPro(): boolean {
    return this.auth.isPro();
  }

  canUseTemplate(isPremiumTemplate: boolean): boolean {
    if (!isPremiumTemplate) return true;
    return this.isPro();
  }

  canPurchaseMonthly(): boolean {
    return this.subStatus()?.canPurchaseMonthly ?? !this.isPro();
  }

  canPurchaseYearly(): boolean {
    const current = this.auth.currentPlan();
    if (current === 'lifetime' || current === 'yearly') return false;
    return this.subStatus()?.canPurchaseYearly ?? true;
  }

  /**
   * Does the signed-in user hold `cap`?
   *
   * Falls back to `isPro()` when status has not loaded yet, which preserves
   * the pre-existing behaviour for Complete-package holders.
   */
  hasCapability(cap: string): boolean {
    const caps = this.subStatus()?.capabilities;
    if (caps) return caps.includes(cap);
    return this.isPro();
  }

  /** True when the user may use the 3 premium PORTFOLIO templates — through
   *  the Complete package or through Portfolio Only. */
  canUsePremiumPortfolioTemplate(): boolean {
    return this.hasCapability(CAPABILITY.PORTFOLIO_PREMIUM_TEMPLATES);
  }

  canPurchasePortfolioPlan(): boolean {
    return this.subStatus()?.canPurchasePortfolio ?? !this.isPro();
  }

  /**
   * Opens Razorpay checkout for Portfolio Only (one-time, 12 months).
   *
   * Sends no amount and no plan: both are fixed server-side and re-read from
   * the Razorpay order during verification, so there is nothing here a
   * tampered client could change.
   */
  async buyPortfolioPlan(couponCode?: string | null): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) return false;

    if (!this.auth.isLoggedIn()) {
      this.notify.warning('Sign in required', 'Please sign in to buy the Portfolio plan.');
      return false;
    }

    await this.getStatus();

    if (this.isPro()) {
      this.notify.warning(
        'Already included',
        'Your current plan already includes every portfolio template.',
      );
      return false;
    }
    if (this.subStatus()?.isPortfolioOnly) {
      this.notify.warning('Already active', 'You already have an active Portfolio Only plan.');
      return false;
    }

    try {
      // The code is the only thing sent. The discount, and the amount
      // charged, are computed server-side from the plan catalogue and
      // re-verified against the Razorpay order, so nothing here is trusted.
      const res = await firstValueFrom(
        this.api.post<any>('subscriptions/portfolio/create-order',
          couponCode ? { couponCode } : {}),
      );
      const { orderId, amount, currency, keyId } = res.data;
      await this.loadScript();
      return this.openPortfolioCheckout({ orderId, amount, currency, keyId });
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.message ?? 'Something went wrong.';
      this.notify.error('Purchase failed', msg);
      return false;
    }
  }

  private openPortfolioCheckout(opts: {
    orderId: string; amount: number; currency: string; keyId: string;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      const rzpOpts = {
        key:         opts.keyId,
        order_id:    opts.orderId,
        amount:      opts.amount,
        currency:    opts.currency,
        name:        'ApnaConverter',
        description: `Portfolio Only - ${PORTFOLIO_PLAN.display}/year`,
        image:       'https://www.apnaconverter.com/favicon.ico',
        prefill: {
          name:  this.auth.user()?.name  ?? '',
          email: this.auth.user()?.email ?? '',
        },
        theme: { color: '#2563eb' },
        modal: { ondismiss: () => resolve(false) },
        handler: async (response: any) => {
          try {
            await firstValueFrom(
              this.api.post('subscriptions/portfolio/verify', {
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature:  response.razorpay_signature,
              }),
            );
            await firstValueFrom(this.auth.getMe());
            await this.getStatus();
            this.notify.success(
              'Portfolio plan active! 🎉',
              'All five portfolio templates are unlocked for the next 12 months.',
            );
            resolve(true);
          } catch {
            // The server may still activate this from the payment.captured
            // webhook, so do not tell the customer the payment was lost.
            this.notify.error(
              'Verification pending',
              'Payment received but we could not confirm it here. Refresh in a minute, or contact support.',
            );
            resolve(false);
          }
        },
      };
      const rzp = new (window as any).Razorpay(rzpOpts);
      rzp.on('payment.failed', () => {
        this.notify.error('Payment failed', 'Your payment was not completed. Please try again.');
        resolve(false);
      });
      rzp.open();
    });
  }

  async getStatus(): Promise<SubscriptionStatus | null> {
    if (!this.auth.isLoggedIn()) return null;
    try {
      const res = await firstValueFrom(this.api.get<any>('subscriptions/status'));
      const status = res.data as SubscriptionStatus;
      this.subStatus.set(status);
      return status;
    } catch { return null; }
  }

  /** Opens Razorpay checkout. Returns true if plan activated. */
  async subscribe(plan: SubscriptionPlan): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) return false;

    if (!this.auth.isLoggedIn()) {
      this.notify.warning('Sign in required', 'Please sign in to subscribe.');
      return false;
    }

    await this.getStatus();

    if (plan === 'monthly' && !this.canPurchaseMonthly()) {
      const currentPlan = this.auth.currentPlan();
      if (currentPlan === 'lifetime') {
        this.notify.warning('Already on Lifetime', 'Lifetime plan includes everything. No upgrade needed.');
      } else if (currentPlan === 'yearly') {
        this.notify.warning('Already on Yearly', 'Yearly plan is higher than Monthly.');
      } else {
        this.notify.warning('Already subscribed', 'You already have an active Monthly plan.');
      }
      return false;
    }

    if (plan === 'yearly' && !this.canPurchaseYearly()) {
      const currentPlan = this.auth.currentPlan();
      if (currentPlan === 'lifetime') {
        this.notify.warning('Already on Lifetime', 'Lifetime plan includes everything. No upgrade needed.');
      } else {
        this.notify.warning('Already on Yearly', 'You already have an active Yearly plan.');
      }
      return false;
    }

    try {
      const res = await firstValueFrom(
        this.api.post<any>('subscriptions/create', { plan })
      );
      const { subscriptionId, keyId } = res.data;
      await this.loadScript();
      return this.openCheckout({ subscriptionId, keyId, plan });
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.message ?? 'Something went wrong.';
      this.notify.error('Subscription failed', msg);
      return false;
    }
  }

  /** Opens Razorpay checkout for a ₹29 per-template purchase. Returns true if template unlocked. */
  async buyTemplate(templateId: string): Promise<boolean> {
    if (!isPlatformBrowser(this.platformId)) return false;
    if (!this.auth.isLoggedIn()) {
      this.notify.warning('Sign in required', 'Please sign in to purchase this template.');
      return false;
    }
    if (this.auth.hasPurchasedTemplate(templateId)) {
      this.notify.warning('Already purchased', 'You already own this template.');
      return false;
    }
    try {
      const res = await firstValueFrom(this.api.post<any>('payments/create-order', { templateId }));
      const { orderId, amount, currency, keyId } = res.data;
      await this.loadScript();
      return this.openTemplatePurchaseCheckout({ orderId, amount, currency, keyId, templateId });
    } catch (err: any) {
      const msg = err?.error?.message ?? err?.message ?? 'Something went wrong.';
      this.notify.error('Purchase failed', msg);
      return false;
    }
  }

  private openTemplatePurchaseCheckout(opts: {
    orderId: string; amount: number; currency: string; keyId: string; templateId: string;
  }): Promise<boolean> {
    return new Promise((resolve) => {
      const rzpOpts = {
        key:      opts.keyId,
        order_id: opts.orderId,
        amount:   opts.amount,
        currency: opts.currency,
        name:     'ApnaConverter',
        description: `Resume Template - ₹29 One-Time`,
        image:    'https://www.apnaconverter.com/favicon.ico',
        prefill: {
          name:  this.auth.user()?.name  ?? '',
          email: this.auth.user()?.email ?? '',
        },
        theme:  { color: '#6366f1' },
        modal:  { ondismiss: () => resolve(false) },
        handler: async (response: any) => {
          try {
            await firstValueFrom(
              this.api.post('payments/verify', {
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature:  response.razorpay_signature,
                templateId:          opts.templateId,
              })
            );
            await firstValueFrom(this.auth.getMe());
            this.notify.success('Template Unlocked! 🎉', 'You can now download this template anytime.');
            resolve(true);
          } catch {
            this.notify.error('Verification failed', 'Payment received but verification failed. Contact support.');
            resolve(false);
          }
        },
      };
      const rzp = new (window as any).Razorpay(rzpOpts);
      rzp.on('payment.failed', () => {
        this.notify.error('Payment failed', 'Your payment was not completed. Please try again.');
        resolve(false);
      });
      rzp.open();
    });
  }

  async cancelSubscription(): Promise<boolean> {
    try {
      await firstValueFrom(this.api.post('subscriptions/cancel', {}));
      await firstValueFrom(this.auth.getMe());
      this.notify.success('Subscription cancelled', 'Access continues until end of billing period.');
      return true;
    } catch (err: any) {
      this.notify.error('Error', err?.error?.message ?? 'Could not cancel subscription.');
      return false;
    }
  }

  async getPaymentHistory(): Promise<any[]> {
    try {
      const res = await firstValueFrom(this.api.get<any>('subscriptions/payments'));
      return res.data?.payments ?? [];
    } catch { return []; }
  }

  async trackDownload(): Promise<void> {
    if (!this.auth.isLoggedIn()) return;
    try { await firstValueFrom(this.api.post('subscriptions/track-download', {})); } catch {}
  }

  syncResumeCount(count: number): void {
    if (!this.auth.isLoggedIn()) return;
    this.api.post('subscriptions/sync-resumes', { count }).subscribe({ error: () => {} });
  }

  private openCheckout(opts: { subscriptionId: string; keyId: string; plan: SubscriptionPlan }): Promise<boolean> {
    return new Promise((resolve) => {
      // Derived from PLAN_PRICES so the Razorpay checkout label follows a
      // reprice automatically. It previously hardcoded ₹99 / ₹699 and would
      // have shown the old price over the new charge.
      const price     = PLAN_PRICES[opts.plan];
      const planLabel = opts.plan === 'monthly'
        ? `Pro Monthly - ${price.display}/month`
        : `Pro Yearly - ${price.display}/year`;
      const rzpOpts = {
        key:             opts.keyId,
        subscription_id: opts.subscriptionId,
        name:            'ApnaConverter',
        description:     planLabel,
        image:           'https://www.apnaconverter.com/favicon.ico',
        prefill: {
          name:  this.auth.user()?.name  ?? '',
          email: this.auth.user()?.email ?? '',
        },
        theme:  { color: '#6366f1' },
        modal:  { ondismiss: () => resolve(false) },
        handler: async (response: any) => {
          try {
            await firstValueFrom(
              this.api.post('subscriptions/verify', {
                razorpay_subscription_id: response.razorpay_subscription_id,
                razorpay_payment_id:      response.razorpay_payment_id,
                razorpay_signature:       response.razorpay_signature,
                plan:                     opts.plan,
              })
            );
            await firstValueFrom(this.auth.getMe());
            this.notify.success('Welcome to Pro! 🎉', `Your ${planLabel} subscription is now active.`);
            resolve(true);
          } catch {
            this.notify.error('Verification failed', 'Payment received but verification failed. Contact support.');
            resolve(false);
          }
        },
      };
      const rzp = new (window as any).Razorpay(rzpOpts);
      rzp.on('payment.failed', () => {
        this.notify.error('Payment failed', 'Your payment was not completed. Please try again.');
        resolve(false);
      });
      rzp.open();
    });
  }

  private loadScript(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).Razorpay) { resolve(); return; }
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload  = () => resolve();
      s.onerror = () => reject(new Error('Failed to load Razorpay'));
      document.head.appendChild(s);
    });
  }
}
