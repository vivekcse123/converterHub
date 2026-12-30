/**
 * One place that decides how long a cached GET stays warm.
 *
 * Before this existed, `HttpCacheService` and `ApiService.getCached` were in
 * place and working, but only two call sites in the whole application opted in
 * — both for the same endpoint — so in practice nothing was cached. The TTLs
 * that did exist were magic numbers written inline at those call sites.
 *
 * The names below describe *how volatile the data is*, not which screen asks
 * for it, so two screens showing the same thing cannot disagree about how
 * stale it may be. Pick by asking "how wrong is this allowed to be?".
 *
 * These are a ceiling on staleness, not a promise of freshness: every mutation
 * invalidates the keys it affects (see `AdminService`), so a user who changes
 * something sees the change immediately regardless of the TTL. The TTL only
 * governs how long *someone else's* change can go unnoticed.
 */
export const CACHE_TTL = {
  /**
   * Operational state that moves on its own: queue depth, failed jobs.
   * Short enough that an admin watching a queue drain sees it move.
   */
  REALTIME: 15_000,

  /**
   * Paginated lists an admin pages through: users, portfolios, conversions,
   * activity logs. Long enough that paging back and forth is free, short
   * enough that a list reopened a minute later is current.
   */
  LIST: 45_000,

  /**
   * Dashboard headline figures and aggregate analytics. The backend already
   * caches `analytics/overview` for 5 minutes server-side, so a longer TTL
   * here would only stack two staleness windows on top of each other.
   */
  SUMMARY: 60_000,

  /**
   * A single record opened in a drawer — one user, one portfolio, one
   * conversion. Opening the same row twice while working through a list should
   * not re-fetch, and a record's own fields rarely change under you.
   */
  DETAIL: 120_000,

  /**
   * Things that change when someone deliberately changes them, and not
   * otherwise: plans, site config. Invalidated explicitly on update, so the
   * long window costs nothing.
   */
  CONFIG: 600_000,
} as const;

/**
 * Endpoints that must never be cached, with the reason, so the next person
 * adding a method here can tell whether theirs belongs on the list.
 *
 *   - Payments and refunds — financial records. A stale refund status is worse
 *     than a slow one, and the brief governing this work asked explicitly that
 *     payment data not be cached.
 *   - `admin/me/permissions` — the RBAC source of truth. It already has a
 *     one-shot cache inside `AdminPermissionService`; a second layer would mean
 *     two things to invalidate on a change of account instead of one.
 *   - Anything auth or entitlement shaped — serving a stale subscription state
 *     shows Pro features to an account that no longer has them.
 *
 * This is documentation, not enforcement: caching is opt-in per call, so an
 * endpoint is uncached unless someone writes `getCached`.
 */
export const NEVER_CACHE = [
  'admin/payments',
  'admin/me/permissions',
] as const;
