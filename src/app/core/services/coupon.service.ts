import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';

export interface CouponQuote {
  code: string;
  description: string | null;
  campaign: string | null;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  originalPaise: number;
  discountPaise: number;
  finalPaise: number;
}

type ApplyState = 'idle' | 'checking' | 'applied' | 'rejected';

/**
 * Applies a promotional code to a plan and holds the resulting quote.
 *
 * Every figure here comes from the server. This service deliberately does no
 * discount arithmetic of its own - not even to preview a percentage - because
 * two implementations of the same rules drift, and the one the customer sees
 * is the one that would be wrong. What is displayed is exactly what the server
 * will charge, and the server recomputes it again at order creation.
 *
 * Applying is also non-binding: it reserves nothing, so a customer can try
 * codes freely. The reservation happens server-side when the order is created.
 */
@Injectable({ providedIn: 'root' })
export class CouponService {
  private readonly api = inject(ApiService);

  private readonly _state = signal<ApplyState>('idle');
  private readonly _quote = signal<CouponQuote | null>(null);
  private readonly _message = signal<string>('');

  readonly state = this._state.asReadonly();
  readonly quote = this._quote.asReadonly();
  readonly message = this._message.asReadonly();

  readonly isChecking = computed(() => this._state() === 'checking');
  readonly isApplied  = computed(() => this._state() === 'applied');
  readonly isRejected = computed(() => this._state() === 'rejected');

  /** The code to send with order creation, or null when none is applied. */
  readonly appliedCode = computed(() => (this._state() === 'applied' ? this._quote()?.code ?? null : null));

  async apply(code: string, plan: string): Promise<boolean> {
    const trimmed = (code || '').trim();
    if (!trimmed) {
      this._state.set('rejected');
      this._message.set('Enter a coupon code.');
      return false;
    }

    this._state.set('checking');
    this._message.set('');

    try {
      const res = await firstValueFrom(
        this.api.post<any>('coupons/validate', { code: trimmed, plan }),
      );
      const data = res?.data ?? {};

      // An invalid code is a 200 with valid:false - a normal answer to a
      // normal question, not an HTTP error.
      if (!data.valid) {
        this._state.set('rejected');
        this._quote.set(null);
        this._message.set(data.message || 'That coupon code is not valid.');
        return false;
      }

      this._quote.set(data as CouponQuote);
      this._state.set('applied');
      this._message.set('Coupon applied.');
      return true;
    } catch (err: any) {
      this._state.set('rejected');
      this._quote.set(null);
      // 429 from the coupon limiter carries its own message; show it rather
      // than a generic failure, so a customer who is being throttled is told.
      this._message.set(err?.error?.message || 'Could not check that coupon. Please try again.');
      return false;
    }
  }

  clear(): void {
    this._state.set('idle');
    this._quote.set(null);
    this._message.set('');
  }

  /** Formats paise as rupees for display, e.g. 14900 to "149". */
  static rupees(paise: number): string {
    return (paise / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
}
