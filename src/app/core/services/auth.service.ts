import { Injectable, signal, computed, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, tap, throwError, catchError } from 'rxjs';
import { ApiService } from './api.service';
import { User, AuthResponse } from '../models/user.model';
import { HttpCacheService } from './http-cache.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  /** Mirrors RENEWAL_GRACE_MS in backend utils/entitlement.js. Razorpay
   *  charges at cycle end and the period is extended by the resulting
   *  webhook, so a paying customer is briefly past their stored period end
   *  through no fault of their own. Changing one side without the other
   *  reintroduces the frontend/backend disagreement this replaced. */
  static readonly RENEWAL_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

  private readonly TOKEN_KEY   = 'ch_access_token';
  private readonly REFRESH_KEY = 'ch_refresh_token';
  private readonly USER_KEY    = 'ch_user';

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly httpCache = inject(HttpCacheService);

  private _user  = signal<User | null>(this.loadStoredUser());
  private _token = signal<string | null>(this.ls(this.TOKEN_KEY));

  readonly user        = this._user.asReadonly();
  readonly token       = this._token.asReadonly();
  readonly isLoggedIn  = computed(() => !!this._token());
  // Any admin-panel-capable role, not just admin/superadmin — editor/support/moderator
  // are restricted-permission panel roles (see admin-permission.service.ts), but they
  // still need the "Admin" entry points shown in the main site header/sidebar.
  readonly isAdmin     = computed(() => ['admin','superadmin','editor','support','moderator'].includes(this._user()?.role ?? ''));
  /**
   * Mirrors the server's entitlement rule in backend utils/entitlement.js.
   *
   * This is a UX-layer fast-path only — the server is always authoritative —
   * but it has to agree with the server or the UI lies in both directions:
   * the old check (`status === 'active'` with no date comparison) hid Pro
   * features from a `past_due` customer the server would happily serve, and
   * showed Pro features to a lapsed subscriber who then got a 403 on click.
   *
   * Keep the three rules below in step with hasActivePaidPlan() server-side:
   *   1. paid plan,
   *   2. status is one that still represents a PAID period — `cancelled` and
   *      `past_due` qualify, because the period already bought has not ended,
   *   3. the period itself has not elapsed (lifetime has no period).
   */
  readonly isPro       = computed(() => {
    if (['admin','superadmin'].includes(this._user()?.role ?? '')) return true;
    const sub = this._user()?.subscription;
    if (!sub || !['monthly','yearly','lifetime'].includes(sub.plan ?? '')) return false;
    if (!['active','past_due','cancelled'].includes(sub.status ?? '')) return false;
    if (sub.plan === 'lifetime') return true;
    if (!sub.currentPeriodEnd) return true;   // fail open, as the server does
    const end = new Date(sub.currentPeriodEnd).getTime();
    if (Number.isNaN(end)) return true;       // unparseable — fail open
    return Date.now() <= end + AuthService.RENEWAL_GRACE_MS;
  });
  readonly isPremium   = this.isPro; // alias
  /**
   * The plan the user is ENTITLED to, not the one stored on the row.
   *
   * Mirrors getUserPlanType() in backend utils/entitlement.js, which returns
   * "free" once a subscription has elapsed. Reading the stored plan directly
   * meant a lapsed subscriber's dashboard still read "Monthly plan" while
   * every Pro feature was (correctly) refused — the badge contradicted the
   * behaviour and made a real expiry look like a bug.
   */
  readonly currentPlan = computed((): 'free' | 'monthly' | 'yearly' | 'lifetime' => {
    if (!this.isPro()) return 'free';
    const plan = this._user()?.subscription?.plan;
    if (plan === 'monthly' || plan === 'yearly' || plan === 'lifetime') return plan;
    return 'free';
  });
  readonly subscriptionEnd = computed(() => this._user()?.subscription?.currentPeriodEnd ?? null);

  constructor(private api: ApiService, private router: Router) {}

  register(name: string, email: string, password: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('auth/register', { name, email, password }).pipe(
      tap((res: any) => this.persistSession(res)));
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('auth/login', { email, password }).pipe(
      tap((res: any) => this.persistSession(res)));
  }

  /** @param googleAccessToken OAuth2 access token from GoogleAuthService.signIn() */
  loginWithGoogle(googleAccessToken: string): Observable<AuthResponse> {
    return this.api.post<AuthResponse>('auth/google', { accessToken: googleAccessToken }).pipe(
      tap((res: any) => this.persistSession(res)));
  }

  logout(): void {
    const refreshToken = this.ls(this.REFRESH_KEY);
    if (refreshToken) {
      this.api.post('auth/logout', { refreshToken }).subscribe({ error: () => {} });
    }
    this.clearSession();
    this.router.navigate(['/']);
  }

  refreshToken(): Observable<any> {
    const refreshToken = this.ls(this.REFRESH_KEY);
    if (!refreshToken) return throwError(() => new Error('No refresh token'));
    return this.api.post<any>('auth/refresh', { refreshToken }).pipe(
      tap((res: any) => {
        const data = res.data || res;
        const at = data.accessToken || data.token;
        const rt = data.refreshToken;
        if (at) { this.lsSet(this.TOKEN_KEY, at); this._token.set(at); }
        if (rt)   this.lsSet(this.REFRESH_KEY, rt);
      }),
      catchError((err) => { this.clearSession(); return throwError(() => err); })
    );
  }

  getMe(): Observable<{ data: { user: User } }> {
    return this.api.get<{ data: { user: User } }>('auth/me').pipe(
      tap((res: any) => {
        this._user.set(res.data.user);
        this.lsSet(this.USER_KEY, JSON.stringify(res.data.user));
      }));
  }

  hasPurchasedTemplate(templateId: string): boolean {
    return (this._user()?.templatePurchases ?? []).some(p => p.templateId === templateId);
  }

  /** Optimistically update local state after a successful payment so the UI unlocks instantly. */
  addPurchasedTemplate(templateId: string): void {
    const u = this._user();
    if (!u) return;
    const updated = { ...u, templatePurchases: [...(u.templatePurchases ?? []), { templateId, purchasedAt: new Date().toISOString() }] };
    this._user.set(updated);
    this.lsSet(this.USER_KEY, JSON.stringify(updated));
  }

  forgotPassword(email: string): Observable<any> {
    return this.api.post<any>('auth/forgot-password', { email });
  }

  resetPassword(token: string, password: string): Observable<any> {
    return this.api.post<any>(`auth/reset-password/${token}`, { password });
  }

  changePassword(currentPassword: string, newPassword: string): Observable<any> {
    return this.api.patch<any>('auth/change-password', { currentPassword, newPassword });
  }

  logoutAllDevices(): Observable<any> {
    return this.api.post<any>('auth/logout-all', {}).pipe(
      tap(() => {
        this.clearSession();
        this.router.navigate(['/']);
      })
    );
  }

  updateProfile(data: { name?: string; timezone?: string }): Observable<any> {
    return this.api.patch<any>('auth/profile', data).pipe(
      tap((res: any) => {
        if (res?.data?.user) {
          this._user.set(res.data.user);
          this.lsSet(this.USER_KEY, JSON.stringify(res.data.user));
        }
      })
    );
  }

  private persistSession(res: AuthResponse): void {
    this.httpCache.clear();
    const { user, accessToken, token, refreshToken } = res.data;
    const at = accessToken || token;
    this.lsSet(this.TOKEN_KEY, at);
    if (refreshToken) this.lsSet(this.REFRESH_KEY, refreshToken);
    this.lsSet(this.USER_KEY, JSON.stringify(user));
    this._token.set(at);
    this._user.set(user);
  }

  private clearSession(): void {
    this.httpCache.clear();
    this.lsRemove(this.TOKEN_KEY);
    this.lsRemove(this.REFRESH_KEY);
    this.lsRemove(this.USER_KEY);
    this._user.set(null);
    this._token.set(null);
  }

  private loadStoredUser(): User | null {
    try {
      const raw = this.ls(this.USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }

  /** Safe localStorage helpers - no-op on server */
  private ls(key: string): string | null {
    return this.isBrowser ? localStorage.getItem(key) : null;
  }
  private lsSet(key: string, value: string): void {
    if (this.isBrowser) localStorage.setItem(key, value);
  }
  private lsRemove(key: string): void {
    if (this.isBrowser) localStorage.removeItem(key);
  }
}
