import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { CACHE_TTL } from './cache-policy';
import {
  AdminStats, ToolStat, DailyStat, QueueStats, Plan, AdminUser, TrendingTool,
  AdminPermissions, AdminPortfolio, AdminConversion, AdminPayment, ActivityLogEntry, SiteConfig,
} from '../models/admin.model';
import { PaginatedApiResponse, ApiResponse } from '../models/user.model';
import { User } from '../models/user.model';

/**
 * The admin panel's data layer.
 *
 * Every read here used to go through the uncached `api.get()`. With 24 GET
 * endpoints and a panel whose normal use is "dashboard → users → back →
 * portfolios → back", that meant the same twelve figures were re-fetched on
 * every return to the dashboard, and opening the same user drawer twice cost
 * two round-trips. The caching service existed; nothing in here opted in.
 *
 * Reads are now cached with a TTL from `CACHE_TTL`, and — the half that makes
 * caching safe rather than merely fast — every mutation invalidates the keys it
 * affects before the caller's own handler runs. Suspending a user drops the
 * user lists and that user's record; nothing else.
 *
 * `ApiService.invalidate` matches on prefix, so `invalidate('admin/users')`
 * clears `admin/users`, `admin/users?page=2&role=support` and
 * `admin/users/<id>` in one call. That is why the prefixes below are written
 * without a query string.
 */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly api = inject(ApiService);

  /**
   * Runs a mutation, then drops the cached reads it could have changed.
   *
   * The `tap` is registered inside the service, so it runs before any handler
   * the calling component attached — a component that re-fetches a list in its
   * own `next` therefore sees an already-empty cache and goes to the network,
   * rather than being handed the pre-mutation response it just invalidated.
   */
  private mutate<T>(request$: Observable<T>, ...prefixes: string[]): Observable<T> {
    return request$.pipe(tap(() => prefixes.forEach((p) => this.api.invalidate(p))));
  }

  /** Every aggregate that counts users, money or conversions. */
  private readonly ANALYTICS = 'admin/analytics';

  // ── Users ──────────────────────────────────────────────────────────────────
  getUsers(params: Record<string, string> = {}): Observable<PaginatedApiResponse<User>> {
    const query = new URLSearchParams(params).toString();
    return this.api.getCached<PaginatedApiResponse<User>>(
      `admin/users${query ? '?' + query : ''}`, CACHE_TTL.LIST);
  }

  getUser(id: string): Observable<ApiResponse<{ user: AdminUser; totalConversions: number }>> {
    return this.api.getCached<ApiResponse<any>>(`admin/users/${id}`, CACHE_TTL.DETAIL);
  }

  createUser(data: Partial<User> & { password: string }): Observable<ApiResponse<{ user: User }>> {
    return this.mutate(this.api.post<ApiResponse<any>>('admin/users', data),
      'admin/users', this.ANALYTICS);
  }

  updateUser(id: string, data: Partial<User>): Observable<ApiResponse<{ user: User }>> {
    return this.mutate(this.api.patch<ApiResponse<any>>(`admin/users/${id}`, data), 'admin/users');
  }

  deleteUser(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.delete<ApiResponse<unknown>>(`admin/users/${id}`),
      'admin/users', this.ANALYTICS);
  }

  suspendUser(id: string, hours = 24, reason?: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/suspend`, { hours, reason }),
      'admin/users');
  }

  unsuspendUser(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/unsuspend`, {}),
      'admin/users');
  }

  banUser(id: string, reason?: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/ban`, { reason }),
      'admin/users');
  }

  unbanUser(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/unban`, {}),
      'admin/users');
  }

  resetUserUsage(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/reset-usage`, {}),
      'admin/users');
  }

  // Entitlement changes move both the user record and the subscription
  // aggregates, so both are dropped.
  grantPro(id: string, data: { plan: string; expiryDate?: string; notes?: string }): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/grant-pro`, data),
      'admin/users', this.ANALYTICS);
  }

  removePro(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/remove-pro`, {}),
      'admin/users', this.ANALYTICS);
  }

  extendSubscription(id: string, data: { days?: number; months?: number; reason?: string }): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/users/${id}/extend-subscription`, data),
      'admin/users', this.ANALYTICS);
  }

  // Uncached: payment records. See NEVER_CACHE in cache-policy.ts.
  getUserPayments(id: string): Observable<ApiResponse<{ payments: any[] }>> {
    return this.api.get<ApiResponse<any>>(`admin/users/${id}/payments`);
  }

  getDetailedSubscriptionStats(): Observable<ApiResponse<any>> {
    return this.api.getCached<ApiResponse<any>>('admin/analytics/subscription-stats', CACHE_TTL.SUMMARY);
  }

  getRevenue(): Observable<ApiResponse<any>> {
    return this.api.getCached<ApiResponse<any>>('admin/analytics/revenue', CACHE_TTL.SUMMARY);
  }

  // ── Analytics ──────────────────────────────────────────────────────────────
  getOverview(): Observable<ApiResponse<AdminStats>> {
    return this.api.getCached<ApiResponse<AdminStats>>('admin/analytics/overview', CACHE_TTL.SUMMARY);
  }

  // Backend reads `days`, not `limit` — fixed to match admin.controller.js's getToolStats.
  getToolStats(days = 30): Observable<ApiResponse<{ stats: ToolStat[]; days: number }>> {
    return this.api.getCached<ApiResponse<any>>(`admin/analytics/tools?days=${days}`, CACHE_TTL.SUMMARY);
  }

  getDailyStats(days = 30): Observable<ApiResponse<{ conversions: (DailyStat & { conversions: number; failed: number })[]; users: { _id: string; newUsers: number }[] }>> {
    return this.api.getCached<ApiResponse<any>>(`admin/analytics/daily?days=${days}`, CACHE_TTL.SUMMARY);
  }

  getSubscriptionStats(): Observable<ApiResponse<{ stats: Array<{ _id: string; count: number }> }>> {
    return this.api.getCached<ApiResponse<any>>('admin/analytics/subscriptions', CACHE_TTL.SUMMARY);
  }

  getTrending(limit = 10, days = 7): Observable<ApiResponse<{ trending: TrendingTool[]; days: number }>> {
    return this.api.getCached<ApiResponse<any>>(
      `admin/analytics/trending?limit=${limit}&days=${days}`, CACHE_TTL.SUMMARY);
  }

  // ── Queue ──────────────────────────────────────────────────────────────────
  getQueueStats(): Observable<ApiResponse<{ stats: QueueStats; available: boolean }>> {
    return this.api.getCached<ApiResponse<any>>('admin/queue/stats', CACHE_TTL.REALTIME);
  }

  getFailedJobs(): Observable<ApiResponse<unknown[]>> {
    return this.api.getCached<ApiResponse<any>>('admin/queue/failed', CACHE_TTL.REALTIME);
  }

  retryJob(jobId: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.post<ApiResponse<unknown>>(`admin/queue/jobs/${jobId}/retry`, {}),
      'admin/queue', 'admin/jobs');
  }

  removeJob(jobId: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.delete<ApiResponse<unknown>>(`admin/queue/jobs/${jobId}`),
      'admin/queue', 'admin/jobs');
  }

  // ── Error Logs ─────────────────────────────────────────────────────────────
  getErrorLogs(limit = 100): Observable<ApiResponse<unknown[]>> {
    return this.api.getCached<ApiResponse<any>>(`admin/logs/errors?limit=${limit}`, CACHE_TTL.REALTIME);
  }

  // ── Plans ──────────────────────────────────────────────────────────────────
  getPlans(): Observable<ApiResponse<Plan[]>> {
    return this.api.getCached<ApiResponse<any>>('admin/plans', CACHE_TTL.CONFIG);
  }

  updatePlan(id: string, data: Partial<Plan>): Observable<ApiResponse<Plan>> {
    return this.mutate(this.api.put<ApiResponse<any>>(`admin/plans/${id}`, data), 'admin/plans');
  }

  // ── Permissions ────────────────────────────────────────────────────────────
  // Uncached on purpose: AdminPermissionService holds the single cached copy,
  // and it resets on every change of account. See cache-policy.ts.
  getMyPermissions(): Observable<ApiResponse<AdminPermissions>> {
    return this.api.get<ApiResponse<any>>('admin/me/permissions');
  }

  // ── Portfolios ─────────────────────────────────────────────────────────────
  getPortfolios(params: Record<string, string> = {}): Observable<PaginatedApiResponse<AdminPortfolio>> {
    const query = new URLSearchParams(params).toString();
    return this.api.getCached<PaginatedApiResponse<AdminPortfolio>>(
      `admin/portfolios${query ? '?' + query : ''}`, CACHE_TTL.LIST);
  }

  getPortfolio(id: string): Observable<ApiResponse<{ portfolio: AdminPortfolio }>> {
    return this.api.getCached<ApiResponse<any>>(`admin/portfolios/${id}`, CACHE_TTL.DETAIL);
  }

  featurePortfolio(id: string, featured: boolean): Observable<ApiResponse<{ portfolio: AdminPortfolio }>> {
    return this.mutate(this.api.patch<ApiResponse<any>>(`admin/portfolios/${id}/feature`, { featured }),
      'admin/portfolios');
  }

  hidePortfolio(id: string, isHidden: boolean, reason?: string): Observable<ApiResponse<{ portfolio: AdminPortfolio }>> {
    return this.mutate(this.api.patch<ApiResponse<any>>(`admin/portfolios/${id}/hide`, { isHidden, reason }),
      'admin/portfolios');
  }

  deletePortfolio(id: string): Observable<ApiResponse<unknown>> {
    return this.mutate(this.api.delete<ApiResponse<unknown>>(`admin/portfolios/${id}`),
      'admin/portfolios', this.ANALYTICS);
  }

  // ── File Conversions ───────────────────────────────────────────────────────
  getConversions(params: Record<string, string> = {}): Observable<PaginatedApiResponse<AdminConversion>> {
    const query = new URLSearchParams(params).toString();
    return this.api.getCached<PaginatedApiResponse<AdminConversion>>(
      `admin/conversions${query ? '?' + query : ''}`, CACHE_TTL.LIST);
  }

  getConversion(id: string): Observable<ApiResponse<{ conversion: AdminConversion }>> {
    return this.api.getCached<ApiResponse<any>>(`admin/conversions/${id}`, CACHE_TTL.DETAIL);
  }

  getAllJobs(): Observable<ApiResponse<unknown[]>> {
    return this.api.getCached<ApiResponse<any>>('admin/jobs', CACHE_TTL.REALTIME);
  }

  // ── Payments ───────────────────────────────────────────────────────────────
  // Deliberately uncached, all of it. See NEVER_CACHE in cache-policy.ts.
  getPayments(params: Record<string, string> = {}): Observable<PaginatedApiResponse<AdminPayment>> {
    const query = new URLSearchParams(params).toString();
    return this.api.get<PaginatedApiResponse<AdminPayment>>(`admin/payments${query ? '?' + query : ''}`);
  }

  getPayment(id: string): Observable<ApiResponse<{ payment: AdminPayment }>> {
    return this.api.get<ApiResponse<any>>(`admin/payments/${id}`);
  }

  // Nothing to invalidate for payments themselves (they are never cached), but
  // a refund moves the revenue aggregates, which are.
  refundPayment(id: string, data: { amount?: number; reason?: string }): Observable<ApiResponse<{ payment: AdminPayment }>> {
    return this.mutate(this.api.post<ApiResponse<any>>(`admin/payments/${id}/refund`, data),
      this.ANALYTICS);
  }

  // ── Activity Logs ──────────────────────────────────────────────────────────
  getActivityLogs(params: Record<string, string> = {}): Observable<PaginatedApiResponse<ActivityLogEntry>> {
    const query = new URLSearchParams(params).toString();
    return this.api.getCached<PaginatedApiResponse<ActivityLogEntry>>(
      `admin/activity-logs${query ? '?' + query : ''}`, CACHE_TTL.LIST);
  }

  // ── Site branding ──────────────────────────────────────────────────────────
  getSiteConfig(): Observable<ApiResponse<{ config: SiteConfig }>> {
    return this.api.getCached<ApiResponse<any>>('admin/settings/site-config', CACHE_TTL.CONFIG);
  }

  updateSiteConfig(data: Partial<SiteConfig>): Observable<ApiResponse<{ config: SiteConfig }>> {
    return this.mutate(this.api.put<ApiResponse<any>>('admin/settings/site-config', data),
      'admin/settings/site-config');
  }
}
