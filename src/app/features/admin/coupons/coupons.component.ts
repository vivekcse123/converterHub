import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminCoupon, AdminCouponService, CouponAnalytics } from '../../../core/services/admin-coupon.service';
import { NotificationService } from '../../../core/services/notification.service';

/**
 * Marketing to Coupon Management.
 *
 * Every figure shown here is reported by the server. In particular the
 * redemption and revenue columns come from the redemption records rather than
 * the counters cached on each coupon, so a lost counter update shows up as a
 * discrepancy instead of being silently trusted.
 */
@Component({
  selector: 'app-admin-coupons',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-xl font-semibold text-content-primary">Coupon Management</h1>
          <p class="text-sm text-content-muted mt-0.5">
            Promotional codes and campaign performance. Changes take effect immediately, with no redeploy.
          </p>
        </div>
        <button type="button" class="btn-primary btn-sm" (click)="openCreate()">New coupon</button>
      </header>

      <!-- Totals -->
      @if (analytics(); as a) {
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="card p-4">
            <p class="text-xs text-content-muted">Redemptions</p>
            <p class="mt-1 text-2xl font-semibold text-content-primary">{{ a.totals.redemptions }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-content-muted">Discount given</p>
            <p class="mt-1 text-2xl font-semibold text-content-primary">₹{{ rupees(a.totals.discountPaise) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-content-muted">Revenue on discounted orders</p>
            <p class="mt-1 text-2xl font-semibold text-content-primary">₹{{ rupees(a.totals.revenuePaise) }}</p>
          </div>
          <div class="card p-4">
            <p class="text-xs text-content-muted">Active coupons</p>
            <p class="mt-1 text-2xl font-semibold text-content-primary">{{ a.activeCoupons }}</p>
          </div>
        </div>
      }

      <!-- Filters -->
      <div class="flex flex-wrap items-end gap-2">
        <div>
          <label for="cp-q" class="label">Code</label>
          <input id="cp-q" type="text" [(ngModel)]="query" (keyup.enter)="reload()"
                 class="input input-sm mt-1" placeholder="Search" />
        </div>
        <div>
          <label for="cp-status" class="label">Status</label>
          <select id="cp-status" [(ngModel)]="status" (change)="reload()"
                  class="input input-sm mt-1">
            <option value="">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
        <button type="button" class="btn-secondary btn-sm" (click)="reload()">Apply</button>
      </div>

      <!-- List -->
      @if (loading()) {
        <p class="text-sm text-content-muted">Loading coupons…</p>
      } @else if (coupons().length === 0) {
        <div class="rounded-xl border border-dashed border-border p-8 text-center">
          <p class="text-sm text-content-muted">No coupons yet. Create one to start a campaign.</p>
        </div>
      } @else {
        <div class="overflow-x-auto rounded-xl border border-border">
          <table class="w-full text-sm">
            <thead class="bg-sunken text-left text-xs uppercase text-content-muted">
              <tr>
                <th class="px-3 py-2">Code</th>
                <th class="px-3 py-2">Discount</th>
                <th class="px-3 py-2">Window</th>
                <th class="px-3 py-2">Used</th>
                <th class="px-3 py-2">Given</th>
                <th class="px-3 py-2">Status</th>
                <th class="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (c of coupons(); track c._id) {
                <tr class="border-t border-border">
                  <td class="px-3 py-2">
                    <span class="font-mono font-semibold text-content-primary">{{ c.code }}</span>
                    @if (c.campaign) { <span class="ml-2 text-xs text-content-muted">{{ c.campaign }}</span> }
                    @if (c.newUsersOnly) { <span class="ml-2 text-xs text-content-muted">new customers</span> }
                  </td>
                  <td class="px-3 py-2">
                    {{ c.discountType === 'percent' ? c.discountValue + '%' : '₹' + rupees(c.discountValue) }}
                  </td>
                  <td class="px-3 py-2 text-xs text-content-muted">
                    {{ c.startsAt ? (c.startsAt | date: 'd MMM yy') : 'now' }}
                    to
                    {{ c.expiresAt ? (c.expiresAt | date: 'd MMM yy') : 'no end' }}
                  </td>
                  <td class="px-3 py-2">
                    {{ c.redeemedCount }}{{ c.maxRedemptions ? ' / ' + c.maxRedemptions : '' }}
                  </td>
                  <td class="px-3 py-2">₹{{ rupees(c.discountedPaise) }}</td>
                  <td class="px-3 py-2">
                    <span class="rounded-full px-2 py-0.5 text-xs font-medium"
                          [class]="c.isActive ? 'bg-success-50 text-success-700 dark:bg-success-950/50 dark:text-success-300'
                                              : 'bg-sunken text-content-muted'">
                      {{ c.isActive ? 'Active' : 'Inactive' }}
                    </span>
                  </td>
                  <td class="px-3 py-2">
                    <div class="flex justify-end gap-2">
                      <button type="button" class="text-xs underline underline-offset-2" (click)="openEdit(c)">Edit</button>
                      <button type="button" class="text-xs underline underline-offset-2"
                              (click)="toggle(c)">{{ c.isActive ? 'Deactivate' : 'Activate' }}</button>
                      <button type="button" class="text-xs text-rose-600 underline underline-offset-2"
                              (click)="remove(c)">Delete</button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      <!-- Campaign performance -->
      @if (analytics()?.byCoupon?.length) {
        <section>
          <h2 class="text-sm font-semibold text-content-primary mb-2">Campaign performance</h2>
          <div class="overflow-x-auto rounded-xl border border-border">
            <table class="w-full text-sm">
              <thead class="bg-sunken text-left text-xs uppercase text-content-muted">
                <tr>
                  <th class="px-3 py-2">Code</th><th class="px-3 py-2">Campaign</th>
                  <th class="px-3 py-2">Redemptions</th><th class="px-3 py-2">Customers</th>
                  <th class="px-3 py-2">Discount</th><th class="px-3 py-2">Revenue</th>
                </tr>
              </thead>
              <tbody>
                @for (r of analytics()!.byCoupon; track r.code) {
                  <tr class="border-t border-border">
                    <td class="px-3 py-2 font-mono">{{ r.code }}</td>
                    <td class="px-3 py-2 text-content-muted">{{ r.campaign || '-' }}</td>
                    <td class="px-3 py-2">{{ r.redemptions }}</td>
                    <td class="px-3 py-2">{{ r.uniqueUsers }}</td>
                    <td class="px-3 py-2">₹{{ rupees(r.discountPaise) }}</td>
                    <td class="px-3 py-2">₹{{ rupees(r.revenuePaise) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>

    <!-- Editor -->
    @if (editing(); as draft) {
      <div class="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
           (click)="cancel()">
        <div class="mt-8 w-full max-w-lg card p-5 shadow-xl"
             (click)="$event.stopPropagation()">
          <h2 class="text-lg font-semibold text-content-primary">
            {{ draft._id ? 'Edit ' + draft.code : 'New coupon' }}
          </h2>

          <div class="mt-4 space-y-3">
            @if (!draft._id) {
              <div>
                <label for="f-code" class="label">Code</label>
                <input id="f-code" type="text" [(ngModel)]="draft.code"
                       class="input mt-1 uppercase font-mono"
                       placeholder="DIWALI40" />
                <p class="mt-1 text-xs text-content-muted">Letters, digits, hyphen and underscore. Cannot be changed later.</p>
              </div>
            }

            <div>
              <label for="f-desc" class="label">Description (shown to the customer)</label>
              <input id="f-desc" type="text" [(ngModel)]="draft.description"
                     class="input mt-1" />
            </div>

            <div>
              <label for="f-campaign" class="label">Campaign label</label>
              <input id="f-campaign" type="text" [(ngModel)]="draft.campaign"
                     class="input mt-1"
                     placeholder="Diwali 2026" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="f-type" class="label">Type</label>
                <select id="f-type" [(ngModel)]="draft.discountType"
                        class="input mt-1">
                  <option value="percent">Percentage</option>
                  <option value="fixed">Fixed amount</option>
                </select>
              </div>
              <div>
                <label for="f-value" class="label">
                  {{ draft.discountType === 'percent' ? 'Percent off' : 'Rupees off' }}
                </label>
                <input id="f-value" type="number" min="1" [ngModel]="valueForDisplay(draft)"
                       (ngModelChange)="setValueFromDisplay(draft, $event)"
                       class="input mt-1" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="f-start" class="label">Starts</label>
                <input id="f-start" type="date" [(ngModel)]="draft.startsAt"
                       class="input mt-1" />
              </div>
              <div>
                <label for="f-end" class="label">Expires</label>
                <input id="f-end" type="date" [(ngModel)]="draft.expiresAt"
                       class="input mt-1" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="f-max" class="label">Total redemption limit</label>
                <input id="f-max" type="number" min="1" [(ngModel)]="draft.maxRedemptions"
                       class="input mt-1"
                       placeholder="unlimited" />
              </div>
              <div>
                <label for="f-per" class="label">Per customer</label>
                <input id="f-per" type="number" min="1" [(ngModel)]="draft.perUserLimit"
                       class="input mt-1" />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="f-min" class="label">Minimum purchase (₹)</label>
                <input id="f-min" type="number" min="0" [ngModel]="toRupees(draft.minPurchasePaise)"
                       (ngModelChange)="draft.minPurchasePaise = toPaise($event)"
                       class="input mt-1" />
              </div>
              <div>
                <label for="f-cap" class="label">Max discount (₹)</label>
                <input id="f-cap" type="number" min="0" [ngModel]="toRupees(draft.maxDiscountPaise)"
                       (ngModelChange)="draft.maxDiscountPaise = toPaise($event)"
                       class="input mt-1"
                       placeholder="uncapped" />
              </div>
            </div>

            <div>
              <p class="label">Applicable plans</p>
              <div class="mt-1 space-y-1">
                @for (p of analytics()?.planCatalogue ?? []; track p.plan) {
                  <label class="flex items-center gap-2 text-sm">
                    <input type="checkbox" [checked]="isPlanSelected(draft, p.plan)"
                           (change)="togglePlan(draft, p.plan)" />
                    <span>{{ p.label }} (₹{{ rupees(p.paise) }})</span>
                    @if (p.recurring) {
                      <span class="text-xs text-amber-700 dark:text-amber-400">needs a Razorpay Offer id</span>
                    }
                  </label>
                }
              </div>
              <p class="mt-1 text-xs text-content-muted">Leave all unticked to allow every plan.</p>
            </div>

            <div>
              <label for="f-offer" class="label">Razorpay Offer id (recurring plans only)</label>
              <input id="f-offer" type="text" [(ngModel)]="draft.razorpayOfferId"
                     class="input mt-1 font-mono"
                     placeholder="offer_ABC123" />
              <p class="mt-1 text-xs text-content-muted">
                Monthly and Yearly are billed by Razorpay against a fixed plan amount, so a discount on them
                must exist as an Offer in the Razorpay dashboard. Without an id here, this coupon is refused
                on those plans rather than showing a discount that would not be charged.
              </p>
            </div>

            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" [(ngModel)]="draft.newUsersOnly" />
              <span>First-time customers only</span>
            </label>

            <label class="flex items-center gap-2 text-sm">
              <input type="checkbox" [(ngModel)]="draft.isActive" />
              <span>Active</span>
            </label>
          </div>

          <div class="mt-5 flex justify-end gap-2">
            <button type="button" class="btn-secondary btn-sm" (click)="cancel()">Cancel</button>
            <button type="button" class="btn-primary btn-sm" [disabled]="saving()" (click)="save()">
              {{ saving() ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class AdminCouponsComponent implements OnInit {
  private readonly svc = inject(AdminCouponService);
  private readonly notify = inject(NotificationService);

  readonly coupons = signal<AdminCoupon[]>([]);
  readonly analytics = signal<CouponAnalytics | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly editing = signal<Partial<AdminCoupon> | null>(null);

  query = '';
  status = '';

  ngOnInit(): void { void this.reload(); void this.loadAnalytics(); }

  async reload(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.svc.list({ q: this.query, status: this.status, limit: 100 });
      this.coupons.set(res.coupons);
    } catch (e: any) {
      this.notify.error('Could not load coupons', e?.error?.message ?? 'Please try again.');
    } finally { this.loading.set(false); }
  }

  private async loadAnalytics(): Promise<void> {
    try { this.analytics.set(await this.svc.analytics()); } catch { /* the list is still usable */ }
  }

  rupees(paise: number | null | undefined): string {
    return ((paise ?? 0) / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }
  toRupees(paise: number | null | undefined): number | null { return paise == null ? null : paise / 100; }
  toPaise(rupees: number | null | undefined): number | null {
    return rupees == null || (rupees as any) === '' ? null : Math.round(Number(rupees) * 100);
  }

  /** A percentage is stored as-is; a fixed amount is stored in paise but
   *  entered in rupees, so only that one is converted. */
  valueForDisplay(d: Partial<AdminCoupon>): number | null {
    if (d.discountValue == null) return null;
    return d.discountType === 'fixed' ? d.discountValue / 100 : d.discountValue;
  }
  setValueFromDisplay(d: Partial<AdminCoupon>, v: number | null): void {
    if (v == null || (v as any) === '') { d.discountValue = undefined; return; }
    d.discountValue = d.discountType === 'fixed' ? Math.round(Number(v) * 100) : Math.round(Number(v));
  }

  isPlanSelected(d: Partial<AdminCoupon>, plan: string): boolean {
    return (d.applicablePlans ?? []).includes(plan);
  }
  togglePlan(d: Partial<AdminCoupon>, plan: string): void {
    const cur = new Set(d.applicablePlans ?? []);
    cur.has(plan) ? cur.delete(plan) : cur.add(plan);
    d.applicablePlans = [...cur];
  }

  openCreate(): void {
    this.editing.set({
      code: '', discountType: 'percent', discountValue: 10,
      perUserLimit: 1, minPurchasePaise: 0, isActive: true, newUsersOnly: false, applicablePlans: [],
    });
  }

  openEdit(c: AdminCoupon): void {
    this.editing.set({
      ...c,
      startsAt: c.startsAt ? c.startsAt.slice(0, 10) : null,
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : null,
      applicablePlans: [...(c.applicablePlans ?? [])],
    });
  }

  cancel(): void { this.editing.set(null); }

  async save(): Promise<void> {
    const draft = this.editing();
    if (!draft) return;
    this.saving.set(true);
    try {
      const body: Partial<AdminCoupon> = {
        ...draft,
        // Dates arrive as yyyy-mm-dd from the date input; send null rather
        // than an empty string so the server clears the field.
        startsAt: draft.startsAt ? new Date(draft.startsAt).toISOString() : null,
        expiresAt: draft.expiresAt ? new Date(draft.expiresAt).toISOString() : null,
        razorpayOfferId: draft.razorpayOfferId?.trim() || null,
      };
      if (draft._id) await this.svc.update(draft._id, body);
      else await this.svc.create(body);

      this.notify.success('Saved', draft._id ? 'Coupon updated.' : 'Coupon created.');
      this.editing.set(null);
      await this.reload();
      await this.loadAnalytics();
    } catch (e: any) {
      this.notify.error('Could not save', e?.error?.message ?? 'Please check the fields and try again.');
    } finally { this.saving.set(false); }
  }

  async toggle(c: AdminCoupon): Promise<void> {
    try {
      await this.svc.setActive(c._id, !c.isActive);
      await this.reload();
    } catch (e: any) {
      this.notify.error('Could not update', e?.error?.message ?? 'Please try again.');
    }
  }

  async remove(c: AdminCoupon): Promise<void> {
    try {
      await this.svc.remove(c._id);
      this.notify.success('Deleted', `${c.code} removed.`);
      await this.reload();
    } catch (e: any) {
      // The server refuses to delete a redeemed coupon, because its
      // redemptions are part of the revenue record. Surface that reason.
      this.notify.error('Could not delete', e?.error?.message ?? 'Please try again.');
    }
  }
}
