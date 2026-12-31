import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardStatsService } from '../../../../core/services/dashboard-stats.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import {
  CAPABILITY_ROWS, ALWAYS_FREE, PLAN_LABELS, unlockedBy, CapabilityId, CapabilityRow,
} from '../../../../shared/data/plan-capabilities.data';

/**
 * Plan & Features — what this account can do, and what it cannot.
 *
 * Driven by the capability list the server resolves, not by an `isPro`
 * boolean, because there are three states and not two. A Portfolio Only
 * customer holds exactly one capability: showing them everything as locked
 * would be wrong, and treating them as Pro would be worse.
 *
 * The "free for everyone" section is as important as the locked list. Several
 * things users assume are paid are not — publishing a portfolio with a public
 * URL is free — and someone upgrading to get one would be paying for what
 * they already have.
 */
@Component({
  selector: 'app-dashboard-plan',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-plan.component.html',
})
export class DashboardPlanComponent implements OnInit {
  readonly stats = inject(DashboardStatsService);
  readonly alwaysFree = ALWAYS_FREE;
  readonly skeletonRows = [1, 2, 3];
  readonly unlockedBy = unlockedBy;

  ngOnInit(): void { this.stats.load(); }

  private readonly held = computed(
    () => new Set((this.stats.stats()?.entitlement.capabilities ?? []) as CapabilityId[])
  );

  readonly included = computed(() => CAPABILITY_ROWS.filter((r) => this.held().has(r.id)));
  readonly locked   = computed(() => CAPABILITY_ROWS.filter((r) => !this.held().has(r.id)));

  readonly planLabel = computed(() => {
    const s = this.stats.stats();
    if (!s) return '';
    if (s.entitlement.tier === 'admin' || s.entitlement.tier === 'enterprise') return 'Admin';
    return PLAN_LABELS[s.billing.plan] ?? s.billing.plan;
  });

  /** Only a Complete plan removes every lock; Portfolio Only is partial. */
  readonly isFullyUnlocked = computed(() => this.locked().length === 0);
  readonly isFree = computed(() => this.included().length === 0);

  readonly quotaBars = computed(() => {
    const e = this.stats.stats()?.entitlement;
    if (!e) return [];
    return [
      {
        label: 'AI requests today', used: e.usedToday.aiRequests,
        limit: e.quotas.aiRequestsPerDay, freeLimit: e.quotas.freeAiRequestsPerDay,
      },
      {
        label: 'ATS scans today', used: e.usedToday.atsScans,
        limit: e.quotas.atsScansPerDay, freeLimit: e.quotas.freeAtsScansPerDay,
      },
    ].map((q) => ({
      ...q,
      // -1 is the unlimited sentinel in SUBSCRIPTION_PLANS.
      unlimited: q.limit === -1,
      pct: q.limit <= 0 ? 0 : Math.min(100, (q.used / q.limit) * 100),
      upgraded: q.limit > q.freeLimit,
    }));
  });

  trackRow = (_: number, r: CapabilityRow) => r.id;
}
