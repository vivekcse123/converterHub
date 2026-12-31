import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';

/**
 * Mirrors GET /api/dashboard/stats.
 *
 * Every field is an aggregate over documents the signed-in user owns. There is
 * deliberately no `credits` figure: the product has no credit system, so the
 * dashboard does not display one. Saved resumes are also absent — they live in
 * the browser, so `ResumeStoreService` is their source, not this.
 */
export interface DashboardStats {
  conversions: {
    total: number; completed: number; failed: number; processing: number; cancelled: number;
    inputBytes: number; outputBytes: number; avgProcessingMs: number | null;
  };
  resumes: {
    downloads: number; blockedDownloads: number; premiumDownloads: number;
    topTemplates: { templateId: string; name: string; count: number }[];
  };
  portfolio:
    | { exists: false }
    | {
        exists: true; username: string; published: boolean; isPublic: boolean;
        isHidden: boolean; liveNow: boolean; views: number; updatedAt: string;
      };
  messages: { unread: number; total: number };
  jobs: { total: number; byStatus: Record<string, number> };
  billing: {
    plan: string; status: string; isPro: boolean; periodEnd: string | null;
    payments: { captured: number; totalPaise: number };
  };
  entitlement: {
    capabilities: string[];
    tier: string;
    quotas: {
      aiRequestsPerDay: number; atsScansPerDay: number;
      freeAiRequestsPerDay: number; freeAtsScansPerDay: number;
    };
    usedToday: { aiRequests: number; atsScans: number };
  };
  analytics: {
    daily: { date: string; count: number }[];
    monthly: { month: string; count: number }[];
    topTools: { tool: string; count: number }[];
    statusBreakdown: Record<string, number>;
  };
  generatedAt: string;
}

interface StatsResponse { data: DashboardStats }

@Injectable({ providedIn: 'root' })
export class DashboardStatsService {
  private readonly api = inject(ApiService);

  private readonly _stats = signal<DashboardStats | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal(false);
  /** Guards against the several widgets that all want stats racing on first paint. */
  private inFlight = false;

  readonly stats = this._stats.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  readonly unreadMessages = computed(() => this._stats()?.messages.unread ?? 0);

  /** `force` bypasses both the in-flight guard and the HTTP cache after a mutation. */
  load(force = false): void {
    if (this.inFlight && !force) return;
    if (this._stats() && !force) return;
    this.inFlight = true;
    this._loading.set(true);
    this._error.set(false);

    const req = force
      ? this.api.get<StatsResponse>('dashboard/stats')
      : this.api.getCached<StatsResponse>('dashboard/stats', 60_000);

    req.subscribe({
      next: (res) => {
        this._stats.set(res.data);
        this._loading.set(false);
        this.inFlight = false;
      },
      error: () => {
        this._error.set(true);
        this._loading.set(false);
        this.inFlight = false;
      },
    });
  }
}
