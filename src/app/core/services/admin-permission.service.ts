import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AdminService } from './admin.service';
import { HttpCacheService } from './http-cache.service';

/** Server-authoritative admin-panel RBAC. Hydrated once (via an
 *  admin.routes.ts resolver) from GET /admin/me/permissions — this service
 *  never hardcodes the role→permission mapping itself, it only caches what
 *  the server said the current admin can do. */
@Injectable({ providedIn: 'root' })
export class AdminPermissionService {
  private adminService = inject(AdminService);

  private readonly _role = signal<string | null>(null);
  private readonly _permissions = signal<Set<string>>(new Set());
  private loaded = false;

  readonly role = this._role.asReadonly();

  constructor() {
    // Forget this admin's permissions whenever the session changes. See
    // `reset()` for what went wrong without it.
    inject(HttpCacheService).onClear(() => this.reset());
  }

  async load(): Promise<void> {
    if (this.loaded) return;
    const res = await firstValueFrom(this.adminService.getMyPermissions());
    this._role.set(res.data.role);
    this._permissions.set(new Set(res.data.permissions));
    this.loaded = true;
  }

  /**
   * Forgets the current admin's role and permissions.
   *
   * Called from `AuthService` on both login and logout. Without it, `loaded`
   * stayed true for the lifetime of the tab: a support admin could sign out, a
   * super admin sign in after them, and `load()` would return early and leave
   * the second admin looking at the first one's permission set — the wrong
   * sidebar entries, and `can()` answering for the wrong account.
   *
   * This gates the UI only; every admin route is enforced server-side by
   * `requirePermission`, so the old behaviour was a correctness and privacy
   * bug rather than a privilege escalation. It still had to go.
   */
  reset(): void {
    this.loaded = false;
    this._role.set(null);
    this._permissions.set(new Set());
  }

  can(key: string): boolean {
    return this._permissions().has(key);
  }

  canAny(...keys: string[]): boolean {
    return keys.some(k => this.can(k));
  }
}
