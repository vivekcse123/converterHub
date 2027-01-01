import { Component, ChangeDetectionStrategy, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';
import { AdminPermissionService } from '../../../core/services/admin-permission.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../shared/components/confirm-dialog/confirm-dialog.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { AdminStatTileComponent } from '../../../shared/components/admin/admin-stat-tile.component';
import { AdminPayment } from '../../../core/models/admin.model';
import { User } from '../../../core/models/user.model';
import { PLAN_PRICES, PORTFOLIO_PLAN } from '../../resume-builder/data/plan-features';

type Tab = 'subscriptions' | 'payments';
type SubStatus = 'active' | 'cancelled' | 'past_due' | 'expired' | 'free';

/** Presentation for each subscription state. Kept in one place so the table,
 *  the filter chips and the detail drawer cannot describe a state differently. */
const SUB_STATE: Record<SubStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info'; hint: string }> = {
  active:    { label: 'Active',    variant: 'success', hint: 'Billing normally' },
  cancelled: { label: 'Cancelling', variant: 'warning', hint: 'Access until period end, will not renew' },
  past_due:  { label: 'Past due',  variant: 'warning', hint: 'Renewal charge failed, retrying' },
  expired:   { label: 'Expired',   variant: 'danger',  hint: 'Period elapsed, no access' },
  free:      { label: 'Free',      variant: 'neutral', hint: 'No paid subscription' },
};

@Component({
  selector: 'app-subscriptions-overview',
  standalone: true,
  imports: [FormsModule, DatePipe, TitleCasePipe, IconComponent, BadgeComponent, AdminStatTileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-7xl mx-auto space-y-6">

      <!-- ── Header ─────────────────────────────────────────────────────── -->
      <header class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="heading-1">Subscriptions &amp; payments</h1>
          <p class="text-sm text-content-secondary mt-1">
            Live subscription states and the payment ledger behind them.
          </p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm" (click)="reloadAll()" [disabled]="loading() || payLoading()">
          <app-icon name="refresh" [size]="14" />
          Refresh
        </button>
      </header>

      <!-- ── Revenue ────────────────────────────────────────────────────── -->
      <section class="space-y-2.5">
        <h2 class="eyebrow">Revenue</h2>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <app-admin-stat-tile label="Today"      icon="credit-card" [loading]="revLoading()" [value]="money(revenue()?.today)" />
          <app-admin-stat-tile label="This month" icon="credit-card" [loading]="revLoading()" [value]="money(revenue()?.thisMonth)" />
          <app-admin-stat-tile label="This year"  icon="credit-card" [loading]="revLoading()" [value]="money(revenue()?.thisYear)" />
          <app-admin-stat-tile label="All time"   icon="credit-card" [loading]="revLoading()" [value]="money(revenue()?.total)" />
        </div>
      </section>

      <!-- ── Subscription mix ───────────────────────────────────────────── -->
      <section class="space-y-2.5">
        <h2 class="eyebrow">Subscriptions</h2>
        <div class="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <app-admin-stat-tile label="Active (all paid)"   [loading]="statLoading()" [value]="statStr(subStats()?.totalActive)" />
          <app-admin-stat-tile label="Monthly"             [loading]="statLoading()" [value]="statStr(subStats()?.totalMonthly)" />
          <app-admin-stat-tile label="Yearly"              [loading]="statLoading()" [value]="statStr(subStats()?.totalYearly)" />
          <app-admin-stat-tile label="Portfolio Only"      [loading]="statLoading()" [value]="statStr(subStats()?.totalPortfolioOnly)" />
          <app-admin-stat-tile label="Expiring in 7 days"  [loading]="statLoading()" [value]="statStr(subStats()?.expiringSoon)" />
        </div>
        <p class="text-xs text-content-muted">
          Monthly {{ priceMonthly }} · Yearly {{ priceYearly }} · Portfolio Only {{ pricePortfolio }},
          one payment with no auto-renew · Lifetime is closed to new purchases; existing lifetime
          customers keep access.
        </p>
        <p class="text-xs text-content-muted">
          "Active (all paid)" counts every paying plan. Portfolio Only customers are paying but are
          <strong>not</strong> Pro: they hold the premium portfolio templates only, so they are shown
          separately rather than folded into a single Pro figure.
        </p>

        <!-- Revenue by plan. Needed to answer "is the ₹149 plan worth keeping",
             which the four time-bucket tiles above cannot: they sum every plan. -->
        @if (revenue()?.byPlan?.length) {
          <div class="card-bordered overflow-hidden mt-1">
            <table class="w-full text-sm">
              <caption class="sr-only">Captured revenue by plan</caption>
              <thead class="bg-surface-light text-xs text-content-muted">
                <tr>
                  <th scope="col" class="text-left font-medium px-3 py-2">Plan</th>
                  <th scope="col" class="text-right font-medium px-3 py-2">Payments</th>
                  <th scope="col" class="text-right font-medium px-3 py-2">Captured revenue</th>
                </tr>
              </thead>
              <tbody>
                @for (row of revenue()!.byPlan!; track row.plan) {
                  <tr class="border-t border-border">
                    <td class="px-3 py-2 text-content-primary">{{ planLabel(row.plan) }}</td>
                    <td class="px-3 py-2 text-right text-content-secondary numeric">{{ row.count }}</td>
                    <td class="px-3 py-2 text-right text-content-primary numeric">{{ money(row.revenue) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <!-- ── Tabs ───────────────────────────────────────────────────────── -->
      <div class="segmented w-fit">
        <button type="button" class="segmented-item" [class.segmented-item-active]="tab() === 'subscriptions'"
                (click)="tab.set('subscriptions')" [attr.aria-pressed]="tab() === 'subscriptions'">Subscriptions</button>
        <button type="button" class="segmented-item" [class.segmented-item-active]="tab() === 'payments'"
                (click)="tab.set('payments')" [attr.aria-pressed]="tab() === 'payments'">Payment ledger</button>
      </div>

      <!-- ══ SUBSCRIPTIONS ═════════════════════════════════════════════════ -->
      @if (tab() === 'subscriptions') {
        <div class="card-bordered overflow-hidden">

          <div class="flex flex-wrap items-center gap-2 p-3 border-b border-border">
            <div class="relative flex-1 min-w-[12rem]">
              <app-icon name="search" [size]="15" class="absolute left-2.5 top-1/2 -translate-y-1/2 text-content-muted pointer-events-none" />
              <label for="sub-search" class="sr-only">Search subscribers by name or email</label>
              <input id="sub-search" type="search" class="input input-sm pl-8" placeholder="Search name or email…"
                     [(ngModel)]="search" (ngModelChange)="onFilterChange()" />
            </div>
            <label for="sub-status" class="sr-only">Filter by subscription status</label>
            <select id="sub-status" class="input input-sm w-auto" [(ngModel)]="subStatusFilter" (ngModelChange)="onFilterChange()">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="cancelled">Cancelling</option>
              <option value="past_due">Past due</option>
              <option value="expired">Expired</option>
            </select>
            <label for="sub-plan" class="sr-only">Filter by plan</label>
            <select id="sub-plan" class="input input-sm w-auto" [(ngModel)]="subPlanFilter" (ngModelChange)="onFilterChange()">
              <option value="">All plans</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="lifetime">Lifetime</option>
              <option value="portfolio_yearly">Portfolio Only</option>
            </select>
            @if (hasSubFilters()) {
              <button type="button" class="btn btn-ghost btn-xs" (click)="clearSubFilters()">Clear</button>
            }
          </div>

          @if (subError()) {
            <div class="p-10 text-center">
              <app-icon name="warning" [size]="26" class="text-danger-fg mx-auto" />
              <p class="text-sm font-medium text-content-primary mt-3">Could not load subscriptions</p>
              <p class="text-xs text-content-muted mt-1">{{ subError() }}</p>
              <button type="button" class="btn btn-secondary btn-sm mt-4" (click)="loadSubs()">Try again</button>
            </div>
          } @else {

            <!-- Desktop / tablet table -->
            <div class="overflow-x-auto hidden md:block">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Plan</th>
                    <th>Rate</th>
                    <th>Status</th>
                    <th>Started</th>
                    <th>Period ends</th>
                    <th>Renewal</th>
                    <th class="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @if (loading()) {
                    @for (i of skeletonRows; track i) {
                      <tr><td colspan="8" class="px-3 py-3"><div class="skeleton h-7"></div></td></tr>
                    }
                  } @else if (subs().length === 0) {
                    <tr><td colspan="8" class="py-14 text-center">
                      <app-icon name="users" [size]="24" class="text-content-muted mx-auto" />
                      <p class="text-sm text-content-secondary mt-2">No subscriptions match these filters.</p>
                      @if (hasSubFilters()) {
                        <button type="button" class="btn btn-secondary btn-xs mt-3" (click)="clearSubFilters()">Clear filters</button>
                      }
                    </td></tr>
                  } @else {
                    @for (u of subs(); track u._id) {
                      <tr class="cursor-pointer" (click)="openDetail(u)">
                        <td>
                          <p class="font-medium text-content-primary">{{ u.name || '-' }}</p>
                          <p class="text-xs text-content-muted">{{ u.email }}</p>
                        </td>
                        <td>
                          <p class="text-content-primary">{{ planLabel(u.subscription?.plan) }}</p>
                          <p class="text-xs text-content-muted">{{ billingCycle(u) }}</p>
                        </td>
                        <td class="numeric text-content-secondary">{{ rateFor(u) }}</td>
                        <td>
                          <app-badge [variant]="state(u).variant" size="sm">{{ state(u).label }}</app-badge>
                          @if (u.subscription?.grantedByAdmin) {
                            <span class="block text-[10px] text-content-muted mt-1">Admin granted</span>
                          }
                        </td>
                        <td class="text-content-muted">{{ u.subscription?.currentPeriodStart ? (u.subscription!.currentPeriodStart | date: 'mediumDate') : '-' }}</td>
                        <td class="text-content-muted">
                          @if (u.subscription?.plan === 'lifetime') { <span class="text-content-secondary">Never</span> }
                          @else { {{ u.subscription?.currentPeriodEnd ? (u.subscription!.currentPeriodEnd | date: 'mediumDate') : '-' }} }
                        </td>
                        <td class="text-xs">{{ renewalNote(u) }}</td>
                        <td class="text-right" (click)="$event.stopPropagation()">
                          <button type="button" class="btn btn-ghost btn-xs" (click)="openDetail(u)">Details</button>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <!-- Mobile: the same records as cards. A 8-column table is not
                 usable at 390px — it wrapped every cell to three lines. -->
            <div class="md:hidden divide-y divide-border-subtle">
              @if (loading()) {
                @for (i of skeletonRows; track i) { <div class="p-3"><div class="skeleton h-16"></div></div> }
              } @else if (subs().length === 0) {
                <div class="py-12 text-center">
                  <p class="text-sm text-content-secondary">No subscriptions match these filters.</p>
                  @if (hasSubFilters()) {
                    <button type="button" class="btn btn-secondary btn-xs mt-3" (click)="clearSubFilters()">Clear filters</button>
                  }
                </div>
              } @else {
                @for (u of subs(); track u._id) {
                  <button type="button" class="w-full text-left p-3.5 hover:bg-surface-light transition-colors" (click)="openDetail(u)">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="font-medium text-content-primary truncate">{{ u.name || '-' }}</p>
                        <p class="text-xs text-content-muted truncate">{{ u.email }}</p>
                      </div>
                      <app-badge [variant]="state(u).variant" size="sm">{{ state(u).label }}</app-badge>
                    </div>
                    <dl class="grid grid-cols-2 gap-x-3 gap-y-1 mt-2.5 text-xs">
                      <div class="flex gap-1.5"><dt class="text-content-muted">Plan</dt><dd class="text-content-secondary">{{ planLabel(u.subscription?.plan) }}</dd></div>
                      <div class="flex gap-1.5"><dt class="text-content-muted">Rate</dt><dd class="text-content-secondary numeric">{{ rateFor(u) }}</dd></div>
                      <div class="flex gap-1.5 col-span-2"><dt class="text-content-muted">Renewal</dt><dd class="text-content-secondary">{{ renewalNote(u) }}</dd></div>
                    </dl>
                  </button>
                }
              }
            </div>

            <div class="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-border text-xs">
              <p class="text-content-muted">
                @if (subTotal() > 0) { {{ subRangeStart() }}–{{ subRangeEnd() }} of {{ subTotal() }} } @else { No results }
              </p>
              <div class="flex items-center gap-2">
                <span class="text-content-muted">Page {{ page() }} / {{ totalPages() }}</span>
                <button type="button" class="btn btn-secondary btn-xs" [disabled]="page() <= 1 || loading()" (click)="goPage(page() - 1)">Previous</button>
                <button type="button" class="btn btn-secondary btn-xs" [disabled]="page() >= totalPages() || loading()" (click)="goPage(page() + 1)">Next</button>
              </div>
            </div>
          }
        </div>
      }

      <!-- ══ PAYMENT LEDGER ════════════════════════════════════════════════ -->
      @if (tab() === 'payments') {
        <div class="card-bordered overflow-hidden">
          <div class="flex flex-wrap items-center gap-2 p-3 border-b border-border">
            <label for="pay-status" class="sr-only">Filter payments by status</label>
            <select id="pay-status" class="input input-sm w-auto" [(ngModel)]="statusFilter" (ngModelChange)="onPayFilterChange()">
              <option value="">All statuses</option>
              <option value="captured">Captured</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <label for="pay-plan" class="sr-only">Filter payments by plan</label>
            <select id="pay-plan" class="input input-sm w-auto" [(ngModel)]="planFilter" (ngModelChange)="onPayFilterChange()">
              <option value="">All plans</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
              <option value="lifetime">Lifetime</option>
              <option value="portfolio_yearly">Portfolio Only</option>
            </select>
            @if (statusFilter || planFilter) {
              <button type="button" class="btn btn-ghost btn-xs" (click)="statusFilter=''; planFilter=''; onPayFilterChange()">Clear</button>
            }
          </div>

          @if (payError()) {
            <div class="p-10 text-center">
              <app-icon name="warning" [size]="26" class="text-danger-fg mx-auto" />
              <p class="text-sm font-medium text-content-primary mt-3">Could not load payments</p>
              <p class="text-xs text-content-muted mt-1">{{ payError() }}</p>
              <button type="button" class="btn btn-secondary btn-sm mt-4" (click)="load()">Try again</button>
            </div>
          } @else {
            <div class="overflow-x-auto hidden md:block">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Invoice</th><th>Customer</th><th>Plan</th><th>Amount</th>
                    <th>Status</th><th>Date</th><th class="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @if (payLoading()) {
                    @for (i of skeletonRows; track i) {
                      <tr><td colspan="7" class="px-3 py-3"><div class="skeleton h-7"></div></td></tr>
                    }
                  } @else if (payments().length === 0) {
                    <tr><td colspan="7" class="py-14 text-center text-content-secondary text-sm">No payments match these filters.</td></tr>
                  } @else {
                    @for (p of payments(); track p._id) {
                      <tr>
                        <td class="text-content-secondary numeric">{{ p.invoiceNumber || '-' }}</td>
                        <td>
                          <p class="text-content-primary">{{ ownerName(p) }}</p>
                          @if (ownerEmail(p)) { <p class="text-xs text-content-muted">{{ ownerEmail(p) }}</p> }
                        </td>
                        <td class="text-content-secondary">{{ planLabel(p.plan) }}</td>
                        <td class="font-medium text-content-primary numeric">{{ paise(p.amount) }}</td>
                        <td><app-badge [variant]="payVariant(p.status)" size="sm">{{ p.status | titlecase }}</app-badge></td>
                        <td class="text-content-muted">{{ p.createdAt | date: 'mediumDate' }}</td>
                        <td class="text-right">
                          @if (perms.can('payments.manage') && p.status === 'captured') {
                            <button type="button" class="btn btn-secondary btn-xs" (click)="refund(p)">Refund</button>
                          }
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <div class="md:hidden divide-y divide-border-subtle">
              @if (payLoading()) {
                @for (i of skeletonRows; track i) { <div class="p-3"><div class="skeleton h-14"></div></div> }
              } @else if (payments().length === 0) {
                <p class="py-12 text-center text-sm text-content-secondary">No payments match these filters.</p>
              } @else {
                @for (p of payments(); track p._id) {
                  <div class="p-3.5">
                    <div class="flex items-start justify-between gap-3">
                      <div class="min-w-0">
                        <p class="font-medium text-content-primary truncate">{{ ownerName(p) }}</p>
                        <p class="text-xs text-content-muted numeric">{{ p.invoiceNumber || '-' }}</p>
                      </div>
                      <app-badge [variant]="payVariant(p.status)" size="sm">{{ p.status | titlecase }}</app-badge>
                    </div>
                    <div class="flex items-center justify-between mt-2 text-xs">
                      <span class="text-content-muted">{{ planLabel(p.plan) }} · {{ p.createdAt | date: 'mediumDate' }}</span>
                      <span class="font-medium text-content-primary numeric">{{ paise(p.amount) }}</span>
                    </div>
                    @if (perms.can('payments.manage') && p.status === 'captured') {
                      <button type="button" class="btn btn-secondary btn-xs mt-2.5 w-full" (click)="refund(p)">Refund</button>
                    }
                  </div>
                }
              }
            </div>

            <div class="flex items-center justify-between gap-3 px-3 py-2.5 border-t border-border text-xs">
              <p class="text-content-muted">
                @if (total() > 0) { {{ payRangeStart() }}–{{ payRangeEnd() }} of {{ total() }} } @else { No results }
              </p>
              <div class="flex items-center gap-2">
                <span class="text-content-muted">Page {{ payPage() }} / {{ payTotalPages() }}</span>
                <button type="button" class="btn btn-secondary btn-xs" [disabled]="payPage() <= 1 || payLoading()" (click)="goPayPage(payPage() - 1)">Previous</button>
                <button type="button" class="btn btn-secondary btn-xs" [disabled]="payPage() >= payTotalPages() || payLoading()" (click)="goPayPage(payPage() + 1)">Next</button>
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- ── Detail drawer ──────────────────────────────────────────────────── -->
    @if (detail(); as u) {
      <div class="fixed inset-0 z-50 flex justify-end bg-navy-950/60 backdrop-blur-sm"
           role="dialog" aria-modal="true" aria-label="Subscription detail" (click)="closeDetail()">
        <div class="bg-elevated w-full sm:max-w-md h-full overflow-y-auto shadow-2xl flex flex-col" (click)="$event.stopPropagation()">

          <div class="sticky top-0 bg-elevated flex items-start justify-between gap-3 px-5 py-4 border-b border-border z-10">
            <div class="min-w-0">
              <h2 class="heading-3 truncate">{{ u.name || '-' }}</h2>
              <p class="text-xs text-content-muted truncate">{{ u.email }}</p>
            </div>
            <button type="button" class="btn-icon-sm btn-ghost shrink-0" (click)="closeDetail()" aria-label="Close">
              <app-icon name="close" [size]="16" />
            </button>
          </div>

          <div class="px-5 py-5 space-y-5 flex-1">
            <div class="flex items-center gap-2">
              <app-badge [variant]="state(u).variant">{{ state(u).label }}</app-badge>
              <span class="text-xs text-content-muted">{{ state(u).hint }}</span>
            </div>

            <dl class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div><dt class="text-xs text-content-muted">Plan</dt><dd class="text-content-primary mt-0.5">{{ planLabel(u.subscription?.plan) }}</dd></div>
              <div><dt class="text-xs text-content-muted">Billing</dt><dd class="text-content-primary mt-0.5">{{ billingCycle(u) }}</dd></div>
              <div><dt class="text-xs text-content-muted">Current rate</dt><dd class="text-content-primary mt-0.5 numeric">{{ rateFor(u) }}</dd></div>
              <div><dt class="text-xs text-content-muted">Admin granted</dt><dd class="text-content-primary mt-0.5">{{ u.subscription?.grantedByAdmin ? 'Yes' : 'No' }}</dd></div>
              <div><dt class="text-xs text-content-muted">Started</dt><dd class="text-content-primary mt-0.5">{{ u.subscription?.currentPeriodStart ? (u.subscription!.currentPeriodStart | date: 'medium') : '-' }}</dd></div>
              <div><dt class="text-xs text-content-muted">Period ends</dt><dd class="text-content-primary mt-0.5">{{ u.subscription?.plan === 'lifetime' ? 'Never' : (u.subscription?.currentPeriodEnd ? (u.subscription!.currentPeriodEnd | date: 'medium') : '-') }}</dd></div>
              <div class="col-span-2"><dt class="text-xs text-content-muted">Renewal</dt><dd class="text-content-primary mt-0.5">{{ renewalNote(u) }}</dd></div>
              @if (u.subscription?.cancelAtPeriodEnd) {
                <div class="col-span-2 rounded-[var(--radius-md)] border border-warning-200 bg-warning-50 px-3 py-2.5 dark:border-warning-800/60 dark:bg-warning-950/40">
                  <p class="text-xs font-medium text-warning-700 dark:text-warning-300">Cancellation scheduled</p>
                  <p class="text-xs text-content-secondary mt-0.5">
                    Access continues until the period ends, then the subscription lapses. No further charges.
                  </p>
                </div>
              }
            </dl>

            <div>
              <h3 class="eyebrow mb-2">Payment history</h3>
              @if (detailPayLoading()) {
                <div class="skeleton h-16"></div>
              } @else if (detailPayments().length === 0) {
                <p class="text-xs text-content-muted">No payments recorded for this customer.</p>
              } @else {
                <ul class="divide-y divide-border-subtle rounded-[var(--radius-md)] border border-border">
                  @for (p of detailPayments(); track p._id) {
                    <li class="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div class="min-w-0">
                        <p class="text-xs font-medium text-content-primary numeric">{{ paise(p.amount) }}</p>
                        <p class="text-[11px] text-content-muted">{{ planLabel(p.plan) }} · {{ p.createdAt | date: 'mediumDate' }}</p>
                      </div>
                      <app-badge [variant]="payVariant(p.status)" size="sm">{{ p.status | titlecase }}</app-badge>
                    </li>
                  }
                </ul>
                <p class="text-[11px] text-content-muted mt-2">
                  Amounts are what was actually charged, so earlier records may differ from today's rate.
                </p>
              }
            </div>
          </div>

          @if (perms.can('users.subscription.manage') && isPaid(u)) {
            <div class="sticky bottom-0 bg-elevated px-5 py-4 border-t border-border flex gap-2">
              <button type="button" class="btn btn-secondary btn-sm flex-1" (click)="extend(u)">Extend 30 days</button>
              <button type="button" class="btn btn-danger btn-sm flex-1" (click)="removePro(u)">Remove Pro</button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class SubscriptionsOverviewComponent implements OnInit {
  private adminService = inject(AdminService);
  private notify = inject(NotificationService);
  private confirmSvc = inject(ConfirmDialogService);
  readonly perms = inject(AdminPermissionService);

  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly tab = signal<Tab>('subscriptions');

  // Prices come from PLAN_PRICES so a repricing flows through without editing
  // this component. Never hardcode a figure here.
  readonly priceMonthly = PLAN_PRICES.monthly.display + PLAN_PRICES.monthly.period;
  readonly priceYearly  = PLAN_PRICES.yearly.display + PLAN_PRICES.yearly.period;
  readonly pricePortfolio = PORTFOLIO_PLAN.display + PORTFOLIO_PLAN.period;

  /** Human label for a plan key, so 'portfolio_yearly' never reaches the UI
   *  as "Portfolio_yearly" via the titlecase pipe. */
  planLabel(plan?: string | null): string {
    switch (plan) {
      case 'monthly':          return 'Monthly';
      case 'yearly':           return 'Yearly';
      case 'lifetime':         return 'Lifetime';
      case 'portfolio_yearly': return 'Portfolio Only';
      default:                 return 'Free';
    }
  }

  readonly revLoading  = signal(true);
  readonly statLoading = signal(true);
  readonly revenue  = signal<{
    today: string; thisMonth: string; thisYear: string; total: string;
    /** Captured revenue split by plan, highest first. Captured only — a
     *  `created` row is an abandoned checkout, not money. */
    byPlan?: { plan: string; revenue: string; count: number }[];
  } | null>(null);
  readonly subStats = signal<{
    totalActive: number; totalMonthly: number; totalYearly: number; expiringSoon: number;
    /** Holders of the ₹149 portfolio plan. Counted apart from Complete
     *  because they are paying customers who are deliberately NOT Pro, so
     *  rolling them into one "active" figure would overstate Pro reach. */
    totalPortfolioOnly?: number;
    totalComplete?: number;
  } | null>(null);

  // ── Subscriptions tab ──────────────────────────────────────────────────
  readonly loading  = signal(true);
  readonly subError = signal<string | null>(null);
  readonly subs     = signal<User[]>([]);
  readonly subTotal = signal(0);
  readonly page     = signal(1);
  readonly limit    = 25;
  readonly totalPages    = computed(() => Math.max(1, Math.ceil(this.subTotal() / this.limit)));
  readonly subRangeStart = computed(() => (this.page() - 1) * this.limit + 1);
  readonly subRangeEnd   = computed(() => Math.min(this.page() * this.limit, this.subTotal()));
  search = '';
  subStatusFilter = '';
  subPlanFilter = '';

  // ── Payments tab ───────────────────────────────────────────────────────
  readonly payLoading = signal(true);
  readonly payError   = signal<string | null>(null);
  readonly payments   = signal<AdminPayment[]>([]);
  readonly total      = signal(0);
  readonly payPage    = signal(1);
  readonly payTotalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.limit)));
  readonly payRangeStart = computed(() => (this.payPage() - 1) * this.limit + 1);
  readonly payRangeEnd   = computed(() => Math.min(this.payPage() * this.limit, this.total()));
  statusFilter = '';
  planFilter = '';

  // ── Detail drawer ──────────────────────────────────────────────────────
  readonly detail = signal<User | null>(null);
  readonly detailPayments = signal<AdminPayment[]>([]);
  readonly detailPayLoading = signal(false);

  private subDebounce?: ReturnType<typeof setTimeout>;
  private payDebounce?: ReturnType<typeof setTimeout>;

  ngOnInit(): void { this.reloadAll(); }

  reloadAll(): void {
    this.revLoading.set(true);
    this.statLoading.set(true);
    this.adminService.getRevenue().subscribe({
      next: (res) => { this.revenue.set(res.data); this.revLoading.set(false); },
      error: () => this.revLoading.set(false),
    });
    this.adminService.getDetailedSubscriptionStats().subscribe({
      next: (res) => { this.subStats.set(res.data); this.statLoading.set(false); },
      error: () => this.statLoading.set(false),
    });
    this.loadSubs();
    this.load();
  }

  // ── Loading ────────────────────────────────────────────────────────────
  loadSubs(): void {
    this.loading.set(true);
    this.subError.set(null);
    const params: Record<string, string> = { page: String(this.page()), limit: String(this.limit) };
    if (this.search.trim())     params['search'] = this.search.trim();
    if (this.subPlanFilter)     params['plan'] = this.subPlanFilter;
    if (this.subStatusFilter)   params['subStatus'] = this.subStatusFilter;
    // No plan filter means "paid subscribers", not "every account" — a free
    // user is not a subscription and would swamp the table.
    if (!this.subPlanFilter && !this.subStatusFilter) params['subStatus'] = 'active';
    this.adminService.getUsers(params).subscribe({
      next: (res) => { this.subs.set(res.data); this.subTotal.set(res.pagination.total); this.loading.set(false); },
      error: (err) => {
        this.subError.set(err?.error?.message ?? 'The server did not respond.');
        this.subs.set([]); this.subTotal.set(0); this.loading.set(false);
      },
    });
  }

  load(): void {
    this.payLoading.set(true);
    this.payError.set(null);
    const params: Record<string, string> = { page: String(this.payPage()), limit: String(this.limit) };
    if (this.statusFilter) params['status'] = this.statusFilter;
    if (this.planFilter) params['plan'] = this.planFilter;
    this.adminService.getPayments(params).subscribe({
      next: (res) => { this.payments.set(res.data); this.total.set(res.pagination.total); this.payLoading.set(false); },
      error: (err) => {
        this.payError.set(err?.error?.message ?? 'The server did not respond.');
        this.payments.set([]); this.total.set(0); this.payLoading.set(false);
      },
    });
  }

  onFilterChange(): void {
    clearTimeout(this.subDebounce);
    this.subDebounce = setTimeout(() => { this.page.set(1); this.loadSubs(); }, 300);
  }
  onPayFilterChange(): void {
    clearTimeout(this.payDebounce);
    this.payDebounce = setTimeout(() => { this.payPage.set(1); this.load(); }, 300);
  }
  goPage(p: number): void { this.page.set(p); this.loadSubs(); }
  goPayPage(p: number): void { this.payPage.set(p); this.load(); }

  hasSubFilters(): boolean { return !!(this.search.trim() || this.subStatusFilter || this.subPlanFilter); }
  clearSubFilters(): void {
    this.search = ''; this.subStatusFilter = ''; this.subPlanFilter = '';
    this.page.set(1); this.loadSubs();
  }

  // ── Presentation helpers ───────────────────────────────────────────────
  /** Revenue endpoint returns pre-formatted strings; only add the symbol. */
  money(v: string | undefined): string { return v == null || v === '' ? '-' : `₹${v}`; }
  statStr(v: number | undefined): string { return v == null ? '-' : v.toLocaleString('en-IN'); }
  paise(amount: number): string { return `₹${(amount / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }

  state(u: User): { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' | 'info'; hint: string } {
    const s = (u.subscription?.status ?? 'free') as SubStatus;
    return SUB_STATE[s] ?? SUB_STATE.free;
  }

  /** Any plan that represents a payment — Portfolio Only included, since it
   *  is money taken and must appear in the paid-subscriber view. */
  isPaid(u: User): boolean {
    return ['monthly', 'yearly', 'lifetime', 'portfolio_yearly']
      .includes(u.subscription?.plan ?? 'free');
  }

  billingCycle(u: User): string {
    switch (u.subscription?.plan) {
      case 'monthly':          return 'Billed monthly';
      case 'yearly':           return 'Billed yearly';
      case 'lifetime':         return 'One-time';
      // Spelled out because support will be asked "when does this renew?" and
      // the answer is that it does not: there is no mandate to cancel.
      case 'portfolio_yearly': return 'One-time, 12 months (no auto-renew)';
      default:                 return '-';
    }
  }

  /**
   * Today's list price for the plan — NOT necessarily what this customer pays.
   * Per-subscriber rates are not stored on the user document, so inventing one
   * would be a fabrication; subscribers grandfathered on the pre-reprice ₹99 /
   * ₹699 keep their original rate and this column will not show it. The drawer
   * shows real charged amounts from their payment history instead.
   */
  rateFor(u: User): string {
    switch (u.subscription?.plan) {
      case 'monthly':  return PLAN_PRICES.monthly.display;
      case 'yearly':   return PLAN_PRICES.yearly.display;
      // Lifetime was withdrawn from sale and no longer appears in PLAN_PRICES,
      // so there is no current rate to quote. These customers keep their access;
      // what they actually paid is in their payment history in the drawer.
      case 'lifetime': return 'Paid once';
      default:         return '-';
    }
  }

  /** Only states the server actually records — never a guessed date. */
  renewalNote(u: User): string {
    const sub = u.subscription;
    if (!sub || sub.plan === 'free') return '-';
    if (sub.plan === 'lifetime') return 'No renewal (lifetime access)';
    if (sub.cancelAtPeriodEnd || sub.status === 'cancelled') return 'Will not renew';
    if (sub.status === 'expired') return 'Lapsed';
    if (sub.status === 'past_due') return 'Payment retrying';
    if (sub.status === 'active' && sub.currentPeriodEnd) {
      const days = Math.ceil((new Date(sub.currentPeriodEnd).getTime() - Date.now()) / 86_400_000);
      return days >= 0 ? `Renews in ${days} day${days === 1 ? '' : 's'}` : 'Renewal overdue';
    }
    return '-';
  }

  ownerName(p: AdminPayment): string {
    return typeof p.userId === 'string' ? p.userId : (p.userId?.name || p.userId?.email || '-');
  }
  ownerEmail(p: AdminPayment): string {
    return typeof p.userId === 'string' ? '' : (p.userId?.name ? (p.userId?.email ?? '') : '');
  }
  payVariant(status: string): 'success' | 'warning' | 'danger' {
    return status === 'captured' ? 'success' : status === 'refunded' ? 'warning' : 'danger';
  }

  // ── Detail drawer ──────────────────────────────────────────────────────
  openDetail(u: User): void {
    this.detail.set(u);
    this.detailPayments.set([]);
    this.detailPayLoading.set(true);
    this.adminService.getUserPayments(u._id).subscribe({
      next: (res) => { this.detailPayments.set(res.data?.payments ?? []); this.detailPayLoading.set(false); },
      error: () => this.detailPayLoading.set(false),
    });
  }
  closeDetail(): void { this.detail.set(null); }

  // ── Actions ────────────────────────────────────────────────────────────
  async refund(p: AdminPayment): Promise<void> {
    const ok = await this.confirmSvc.open({
      icon: 'warning',
      title: `Refund ${this.paise(p.amount)}?`,
      message: `This refunds invoice ${p.invoiceNumber || p._id} for ${this.ownerName(p)} through Razorpay. Refunds cannot be reversed.`,
      confirmLabel: 'Refund payment',
      danger: true,
    });
    if (!ok) return;
    this.adminService.refundPayment(p._id, { reason: 'Refunded by admin' }).subscribe({
      next: () => { this.notify.success('Payment refunded'); this.load(); },
      error: (err) => this.notify.error('Refund failed', err?.error?.message),
    });
  }

  async extend(u: User): Promise<void> {
    const ok = await this.confirmSvc.open({
      title: 'Extend by 30 days?',
      message: `${u.name || u.email}'s current period end moves 30 days later. No charge is taken.`,
      confirmLabel: 'Extend',
    });
    if (!ok) return;
    this.adminService.extendSubscription(u._id, { days: 30, reason: 'Extended by admin' }).subscribe({
      next: () => { this.notify.success('Subscription extended'); this.closeDetail(); this.loadSubs(); },
      error: (err) => this.notify.error('Could not extend', err?.error?.message),
    });
  }

  async removePro(u: User): Promise<void> {
    const ok = await this.confirmSvc.open({
      icon: 'warning',
      title: 'Remove Pro access?',
      message: `${u.name || u.email} drops to the free plan immediately and loses premium templates, the portfolio builder and Pro usage limits. This does not issue a refund.`,
      confirmLabel: 'Remove Pro',
      danger: true,
    });
    if (!ok) return;
    this.adminService.removePro(u._id).subscribe({
      next: () => { this.notify.success('Pro access removed'); this.closeDetail(); this.loadSubs(); },
      error: (err) => this.notify.error('Could not remove Pro', err?.error?.message),
    });
  }
}
