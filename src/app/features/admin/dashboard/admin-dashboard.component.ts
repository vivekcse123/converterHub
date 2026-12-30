import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { Observable, of, catchError } from 'rxjs';
import { AdminService } from '../../../core/services/admin.service';
import { AdminPermissionService } from '../../../core/services/admin-permission.service';
import { AdminStatTileComponent } from '../../../shared/components/admin/admin-stat-tile.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AdminStats, QueueStats, TrendingTool, ActivityLogEntry } from '../../../core/models/admin.model';

interface RevenueSummary {
  today: string; thisMonth: string; thisYear: string; total: string; totalPayments: number;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, AdminStatTileComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-7xl mx-auto space-y-6">
      <div class="dash-page-head">
        <div>
          <h1 class="heading-1">Dashboard</h1>
          <p class="mt-1 text-[0.8125rem] text-content-muted">Real-time platform overview.</p>
        </div>
        <button type="button" class="btn-secondary btn-sm" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="14" />
          {{ loading() ? 'Refreshing…' : 'Refresh' }}
        </button>
      </div>

      @if (loadError()) {
        <div class="flex items-center gap-3 rounded-[var(--radius-lg)] border border-danger-200 bg-danger-50 p-4
                    dark:border-danger-800/60 dark:bg-danger-950/30">
          <app-icon name="alert-circle" [size]="18" class="shrink-0 text-danger-fg" />
          <div class="min-w-0">
            <p class="text-[0.875rem] font-semibold text-danger-700 dark:text-danger-300">Couldn't load dashboard data</p>
            <p class="text-xs text-danger-700/80 dark:text-danger-300/80">{{ loadError() }}</p>
          </div>
          <button type="button" class="btn-secondary btn-sm ml-auto shrink-0" (click)="load()">Retry</button>
        </div>
      } @else {
        <!-- Twelve equal tiles in one flat grid gave the page no reading
             order. They are now three labelled groups, each a single
             hairline-split surface. -->
        @for (group of statGroups(); track group.title) {
          <section>
            <h2 class="eyebrow mb-3">{{ group.title }}</h2>
            <div class="grid grid-cols-2 gap-px overflow-hidden rounded-[var(--radius-lg)]
                        border border-border bg-border lg:grid-cols-4">
              @for (t of group.tiles; track t.label) {
                <app-admin-stat-tile [label]="t.label" [icon]="t.icon" [loading]="t.pending" [value]="t.value" />
              }
            </div>
          </section>
        }

        <div class="grid lg:grid-cols-2 gap-4">
          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="heading-3">Top tools (7 days)</h2>
              <a routerLink="/admin/analytics" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">View analytics →</a>
            </div>
            @if (trendingPending()) {
              <div class="space-y-2">
                @for (i of [1,2,3,4]; track i) { <div class="h-8 rounded-md bg-slate-100 dark:bg-slate-800 animate-pulse"></div> }
              </div>
            } @else if (trending().length === 0) {
              <p class="text-sm text-content-muted py-4">No tool usage recorded yet.</p>
            } @else {
              <div class="space-y-1">
                @for (t of trending(); track t.tool) {
                  <div class="flex items-center justify-between py-1.5 text-sm">
                    <span class="text-content-secondary">{{ t.tool }}</span>
                    <span class="font-semibold text-content-primary tabular-nums">{{ t.count }}</span>
                  </div>
                }
              </div>
            }
          </div>

          <div class="card p-5">
            <div class="flex items-center justify-between mb-4">
              <h2 class="heading-3">Recent activity</h2>
              @if (perms.can('activity.view')) {
                <a routerLink="/admin/activity" class="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400">View all →</a>
              }
            </div>
            @if (!perms.can('activity.view')) {
              <p class="text-sm text-content-muted py-4">You don't have permission to view activity logs.</p>
            } @else if (activityPending()) {
              <div class="space-y-2">
                @for (i of [1,2,3]; track i) { <div class="h-10 rounded-md bg-slate-100 dark:bg-slate-800 animate-pulse"></div> }
              </div>
            } @else if (recentActivity().length === 0) {
              <p class="text-sm text-content-muted py-4">No activity recorded yet. This log starts tracking from today.</p>
            } @else {
              <div class="divide-y divide-border">
                @for (entry of recentActivity(); track entry._id) {
                  <div class="py-2 text-sm">
                    <p class="text-content-primary"><span class="font-medium">{{ entry.actorEmail }}</span>: {{ entry.action }}</p>
                    <p class="text-xs text-content-muted">{{ entry.createdAt | date: 'short' }}</p>
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private adminService = inject(AdminService);
  readonly perms = inject(AdminPermissionService);

  readonly loadError = signal<string | null>(null);
  readonly stats = signal<AdminStats | null>(null);
  readonly revenue = signal<RevenueSummary | null>(null);
  readonly subStats = signal<{ totalActive: number } | null>(null);
  readonly queue = signal<QueueStats | null>(null);
  readonly trending = signal<TrendingTool[]>([]);
  readonly recentActivity = signal<ActivityLogEntry[]>([]);
  readonly portfoliosTotal = signal<number | null>(null);
  readonly publishedTotal = signal<number | null>(null);

  /**
   * How many of the eight requests are still in the air.
   *
   * The dashboard used to hold one `loading` flag set by a single `forkJoin`,
   * which meant every tile and both panels stayed skeletons until the slowest
   * of eight endpoints answered — the figures that were ready in 80 ms were
   * held back by the aggregate that took 900 ms. The requests were already
   * parallel; it was the *rendering* that was all-or-nothing.
   *
   * Each request now settles on its own and paints the moment it lands. This
   * counter exists only so the Refresh button can show progress; nothing waits
   * on it.
   */
  private readonly inFlight = signal(0);
  readonly loading = computed(() => this.inFlight() > 0);

  /** Per-section pending flags, so a section's skeleton tracks its own data. */
  readonly statsPending = computed(() => this.stats() === null && this.loading());
  readonly revenuePending = computed(() => this.revenue() === null && this.loading());
  readonly subStatsPending = computed(() => this.subStats() === null && this.loading());
  readonly queuePending = computed(() => this.queue() === null && this.loading());
  readonly portfoliosPending = computed(() => this.portfoliosTotal() === null && this.loading());
  readonly publishedPending = computed(() => this.publishedTotal() === null && this.loading());
  readonly trendingPending = signal(true);
  readonly activityPending = signal(true);

  /**
   * The twelve headline figures, grouped. Previously they were twelve
   * hand-written <app-admin-stat-tile> tags in one flat grid, which meant
   * the page had no reading order and adding a figure meant editing markup.
   */
  readonly statGroups = computed(() => [
    {
      title: 'Users & subscriptions',
      tiles: [
        { label: 'Total users',          icon: 'users'        as const, value: this.stats()?.users?.total ?? '-',   pending: this.statsPending() },
        { label: 'New users today',      icon: 'trending-up'  as const, value: this.stats()?.users?.today ?? '-',   pending: this.statsPending() },
        { label: 'Active users (7d)',    icon: 'activity'     as const, value: this.stats()?.users?.active ?? '-',  pending: this.statsPending() },
        { label: 'Active subscriptions', icon: 'credit-card'  as const, value: this.subStats()?.totalActive ?? '-', pending: this.subStatsPending() },
      ],
    },
    {
      title: 'Content & conversions',
      tiles: [
        { label: 'Portfolios created',  icon: 'globe'     as const, value: this.portfoliosTotal() ?? '-',             pending: this.portfoliosPending() },
        { label: 'Published websites',  icon: 'globe'     as const, value: this.publishedTotal() ?? '-',              pending: this.publishedPending() },
        { label: 'File conversions',    icon: 'file-text' as const, value: this.stats()?.conversions?.total ?? '-',   pending: this.statsPending() },
        { label: 'Failed conversions',  icon: 'file-text' as const, value: this.stats()?.conversions?.failed ?? '-',  pending: this.statsPending() },
      ],
    },
    {
      title: 'Revenue & queue',
      tiles: [
        { label: 'Revenue today',      icon: 'credit-card' as const, value: '₹' + (this.revenue()?.today ?? '0'),     pending: this.revenuePending() },
        { label: 'Revenue this month', icon: 'credit-card' as const, value: '₹' + (this.revenue()?.thisMonth ?? '0'), pending: this.revenuePending() },
        { label: 'Queue: waiting',     icon: 'database'    as const, value: this.queue()?.waiting ?? '-',            pending: this.queuePending() },
        { label: 'Queue: failed',      icon: 'database'    as const, value: this.queue()?.failed ?? '-',             pending: this.queuePending() },
      ],
    },
  ]);

  ngOnInit(): void {
    this.load();
  }

  /**
   * Subscribes to one dashboard request, applies it, and decrements the
   * in-flight counter whichever way it ends.
   *
   * A failing endpoint no longer takes the page down with it. `forkJoin` emits
   * nothing at all if any one source errors, so a single unreachable endpoint
   * — the queue, say, which returns `available: false` when Redis is absent —
   * used to blank all twelve figures and show "Couldn't load dashboard data"
   * over a dashboard whose other seven endpoints had answered fine. Each
   * request now fails alone: its own section shows the dash it already shows
   * for "no data", and the rest of the page is unaffected.
   *
   * The error banner is reserved for `overview`, the one request that supplies
   * enough of the page that its absence means there is nothing to look at.
   */
  private track<T>(
    request$: Observable<T>,
    apply: (value: T) => void,
    opts: { critical?: boolean; settle?: () => void } = {},
  ): void {
    this.inFlight.update((n) => n + 1);
    request$
      .pipe(catchError((err) => {
        if (opts.critical) this.loadError.set(err?.error?.message || 'The backend may be unreachable.');
        return of(null);
      }))
      .subscribe((value) => {
        if (value !== null) apply(value);
        // Runs on failure too. A section whose own pending flag is only
        // cleared by `apply` would skeleton forever behind a failed request,
        // which is a worse outcome than the empty state it should fall back to.
        opts.settle?.();
        this.inFlight.update((n) => n - 1);
      });
  }

  load(): void {
    this.loadError.set(null);
    this.trendingPending.set(true);
    this.activityPending.set(true);

    // Still eight parallel requests — unchanged — but eight independent
    // renders instead of one joined one.
    this.track(this.adminService.getOverview(), (r) => this.stats.set(r.data), { critical: true });
    this.track(this.adminService.getRevenue(), (r) => this.revenue.set(r.data));
    this.track(this.adminService.getDetailedSubscriptionStats(), (r) => this.subStats.set(r.data));
    this.track(this.adminService.getQueueStats(), (r) => this.queue.set(r.data.stats));
    this.track(this.adminService.getPortfolios({ limit: '1' }),
      (r) => this.portfoliosTotal.set(r.pagination.total));
    this.track(this.adminService.getPortfolios({ limit: '1', status: 'published' }),
      (r) => this.publishedTotal.set(r.pagination.total));

    this.track(this.adminService.getTrending(6, 7),
      (r) => this.trending.set(r.data.trending),
      { settle: () => this.trendingPending.set(false) });

    if (this.perms.can('activity.view')) {
      this.track(this.adminService.getActivityLogs({ limit: '6' }),
        (r) => this.recentActivity.set(r.data),
        { settle: () => this.activityPending.set(false) });
    } else {
      this.activityPending.set(false);
    }
  }
}
