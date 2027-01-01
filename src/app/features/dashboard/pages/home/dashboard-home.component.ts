import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';
import { ProjectsPinService } from '../../../../core/services/projects-pin.service';
import { DashboardNotificationsService } from '../../../../core/services/dashboard-notifications.service';
import { DashboardStatsService } from '../../../../core/services/dashboard-stats.service';
import { ResumeStoreService } from '../../../resume-builder/services/resume-store.service';
import { PortfolioStoreService } from '../../../portfolio-builder/services/portfolio-store.service';
import { DASHBOARD_QUICK_ACTIONS } from '../../../../shared/data/dashboard-nav.data';
import { formatBytes, formatRelativeTime } from '../../../../shared/utils/format.util';
import { IconName } from '../../../../shared/data/icon-paths.data';
import { CAPABILITY_ROWS } from '../../../../shared/data/plan-capabilities.data';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';

/** Mirrors CAP in backend config/plans.js via the shared matrix. */
const TOTAL_CAPABILITIES = CAPABILITY_ROWS.length;

interface ConversionHistoryItem {
  _id: string;
  tool: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  outputFile?: { fileName?: string; url?: string };
  createdAt: string;
}

interface HistoryResponse {
  data: ConversionHistoryItem[];
}

@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    TitleCasePipe,
    BadgeComponent,
    IconComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-home.component.html',
})
export class DashboardHomeComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly resumeStore = inject(ResumeStoreService);
  readonly portfolioStore = inject(PortfolioStoreService);
  readonly projectsPin = inject(ProjectsPinService);
  readonly notifications = inject(DashboardNotificationsService);
  readonly dashStats = inject(DashboardStatsService);
  private readonly api = inject(ApiService);

  readonly quickActions = DASHBOARD_QUICK_ACTIONS;

  /**
   * The four usage figures, as data rather than four hand-written template
   * tiles. Keeping them in one array is what lets the strip render as a
   * single hairline-split grid; it also means a new figure is one entry
   * here instead of another copy of the markup.
   */
  readonly usageStats = computed(() => {
    const s = this.dashStats.stats();
    const u = this.auth.user()?.usage;

    // Counted from the user's own ConversionHistory / ResumeDownloadLog /
    // Portfolio documents by GET /api/dashboard/stats. `usage.*` on the User
    // document is a running counter that history pruning can leave stale, so
    // it is only the fallback while the aggregate is still in flight.
    //
    // There is no "credits remaining" tile: this product has no credit system,
    // and a tile reading "0 credits" or "unlimited" would be inventing one.
    const tiles: { label: string; icon: IconName; value: string }[] = [
      {
        label: 'Total conversions',
        icon: 'refresh',
        value: (s ? s.conversions.total : (u?.totalConversions ?? 0)).toString(),
      },
      {
        label: 'Files processed',
        icon: 'file-check',
        value: (s ? s.conversions.completed : (u?.totalFilesUploaded ?? 0)).toString(),
      },
      {
        label: 'Resume downloads',
        icon: 'download',
        value: (s?.resumes.downloads ?? 0).toString(),
      },
      {
        label: 'Saved resumes',
        icon: 'file-text',
        // Resumes live in this browser, so the store is their only source.
        value: this.resumeStore.resumes().length.toString(),
      },
      {
        label: 'Data processed',
        icon: 'database',
        value: formatBytes(s ? s.conversions.inputBytes : u?.totalStorageUsed),
      },
      {
        label: 'Portfolio visitors',
        icon: 'eye',
        value: (s && s.portfolio.exists ? s.portfolio.views : 0).toString(),
      },
      {
        label: 'Enquiries',
        icon: 'mail',
        value: (s?.messages.total ?? 0).toString(),
      },
      {
        label: 'Plan',
        icon: 'credit-card',
        value: this.planLabel(),
      },
    ];
    return tiles;
  });

  /**
   * How many capabilities this account does not hold. Drives the awareness
   * strip below the usage summary. Zero for a Complete plan, so the strip
   * disappears rather than nagging someone who has already bought everything.
   */
  readonly lockedCount = computed(() => {
    const s = this.dashStats.stats();
    if (!s) return 0;
    return Math.max(0, TOTAL_CAPABILITIES - s.entitlement.capabilities.length);
  });

  planLabel(): string {
    const s = this.dashStats.stats();
    const plan = s?.billing.plan ?? this.auth.user()?.subscription?.plan ?? 'free';
    const labels: Record<string, string> = {
      free: 'Free',
      monthly: 'Pro Monthly',
      yearly: 'Pro Yearly',
      lifetime: 'Pro Lifetime',
      portfolio_yearly: 'Portfolio Only',
    };
    return labels[plan] ?? plan;
  }

  readonly formatBytes = formatBytes;
  readonly formatRelativeTime = formatRelativeTime;

  readonly skeletonRows = [1, 2, 3];

  readonly historyLoading = signal(true);
  readonly historyError = signal(false);
  readonly recentHistory = signal<ConversionHistoryItem[]>([]);

  readonly greeting = computed(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  });

  readonly recentResumes = computed(() =>
    [...this.resumeStore.resumes()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4)
  );

  ngOnInit(): void {
    this.portfolioStore.load();
    this.dashStats.load();

    this.api.getCached<HistoryResponse>('history?page=1&limit=6', 60_000).subscribe({
      next: (res) => {
        this.recentHistory.set(res.data ?? []);
        this.historyLoading.set(false);
      },
      error: () => {
        this.historyError.set(true);
        this.historyLoading.set(false);
      },
    });
  }

  isResumePinned(id: string): boolean {
    return this.projectsPin.isPinned('resume', id);
  }

  toggleResumePin(id: string, name: string): void {
    this.projectsPin.toggle({ type: 'resume', id, label: name || 'Untitled Resume', route: '/resume-builder', icon: 'file-text' });
  }

  unpin(type: 'resume' | 'portfolio' | 'biodata', id: string): void {
    const item = this.projectsPin.pinned().find((p) => p.type === type && p.id === id);
    if (item) this.projectsPin.toggle(item);
  }

  openResume(id: string): void {
    this.resumeStore.setActive(id);
  }

  statusVariant(status: ConversionHistoryItem['status']): 'success' | 'warning' | 'danger' | 'info' {
    if (status === 'completed') return 'success';
    if (status === 'failed' || status === 'cancelled') return 'danger';
    return 'info';
  }
}
