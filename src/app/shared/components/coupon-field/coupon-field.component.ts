import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CouponService } from 'src/app/core/services/coupon.service';

/**
 * Coupon entry and the resulting price summary for a checkout.
 *
 * Shows only figures the server returned. There is no arithmetic in this
 * component - not even multiplying a percentage - so what the customer reads
 * is what the server will charge. `appliedCode` is what the caller passes to
 * order creation; the server re-validates and re-prices it there regardless.
 */
@Component({
  selector: 'app-coupon-field',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="rounded-[var(--radius-lg)] border border-border p-4">
      @if (!coupons.isApplied()) {
        <label [attr.for]="inputId" class="label">
          Have a coupon?
        </label>
        <div class="mt-2 flex gap-2">
          <input
            [id]="inputId"
            type="text"
            autocapitalize="characters"
            autocomplete="off"
            spellcheck="false"
            [(ngModel)]="code"
            (keyup.enter)="apply()"
            [disabled]="coupons.isChecking() || disabled()"
            placeholder="Enter code"
            class="input input-sm flex-1 min-w-0 uppercase tracking-wide" />
          <button
            type="button"
            (click)="apply()"
            [disabled]="coupons.isChecking() || disabled() || !code.trim()"
            class="btn-primary btn-sm shrink-0 min-h-[44px]">
            {{ coupons.isChecking() ? 'Checking…' : 'Apply' }}
          </button>
        </div>

        @if (coupons.isRejected() && coupons.message()) {
          <p class="mt-2 text-sm text-danger-fg" role="alert" data-coupon-error>
            {{ coupons.message() }}
          </p>
        }
      } @else {
        <div class="flex items-start justify-between gap-3" data-coupon-applied>
          <div class="min-w-0">
            <p class="text-sm font-semibold text-success-fg">
              {{ quote()?.code }} applied
            </p>
            @if (quote()?.description) {
              <p class="text-xs text-content-muted mt-0.5">{{ quote()?.description }}</p>
            }
          </div>
          <button
            type="button"
            (click)="remove()"
            class="shrink-0 text-sm font-medium text-content-muted hover:text-danger-fg underline underline-offset-2"
            data-coupon-remove>
            Remove
          </button>
        </div>
      }

      <!-- Price summary. Rendered only once the server has priced the
           coupon, so there is never a moment where a total is guessed. -->
      @if (quote(); as q) {
        <dl class="mt-3 space-y-1.5 border-t border-border pt-3 text-sm">
          <div class="flex justify-between">
            <dt class="text-content-muted">Original price</dt>
            <dd class="text-content-muted line-through" data-coupon-original>₹{{ rupees(q.originalPaise) }}</dd>
          </div>
          <div class="flex justify-between">
            <dt class="text-content-muted">Discount</dt>
            <dd class="font-medium text-success-fg" data-coupon-discount>
              −₹{{ rupees(q.discountPaise) }}
            </dd>
          </div>
          <div class="flex justify-between border-t border-border pt-1.5">
            <dt class="font-semibold text-content-primary">You pay</dt>
            <dd class="font-bold text-content-primary" data-coupon-final>₹{{ rupees(q.finalPaise) }}</dd>
          </div>
        </dl>
      }
    </div>
  `,
})
export class CouponFieldComponent {
  readonly coupons = inject(CouponService);

  /** Plan key the coupon is priced against, e.g. "portfolio_yearly". */
  readonly plan = input.required<string>();
  readonly disabled = input(false);

  /** Emits the applied code, or null when it is removed. */
  readonly codeChange = output<string | null>();

  readonly inputId = `coupon-${Math.random().toString(36).slice(2, 8)}`;
  code = '';

  readonly quote = computed(() => this.coupons.quote());

  rupees(paise: number): string { return CouponService.rupees(paise); }

  async apply(): Promise<void> {
    const okay = await this.coupons.apply(this.code, this.plan());
    this.codeChange.emit(okay ? this.coupons.appliedCode() : null);
  }

  remove(): void {
    this.coupons.clear();
    this.code = '';
    this.codeChange.emit(null);
  }
}
