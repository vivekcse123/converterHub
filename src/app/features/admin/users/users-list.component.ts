import { Component, ChangeDetectionStrategy, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { DatePipe, TitleCasePipe } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';
import { AdminPermissionService } from '../../../core/services/admin-permission.service';
import { NotificationService } from '../../../core/services/notification.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { AdminUser } from '../../../core/models/admin.model';
import { UserDetailDrawerComponent } from './user-detail-drawer.component';

@Component({
  selector: 'app-users-list',
  standalone: true,
  imports: [FormsModule, DatePipe, TitleCasePipe, IconComponent, BadgeComponent, AvatarComponent, UserDetailDrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-7xl mx-auto space-y-5">
      <div class="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 class="heading-1">Users</h1>
          <p class="mt-1 text-[0.8125rem] text-content-muted">{{ total() }} total</p>
        </div>
        @if (perms.can('users.edit')) {
          <button type="button" class="btn-primary btn-sm" (click)="openCreate()">
            <app-icon name="plus" [size]="15" /> New user
          </button>
        }
      </div>

      <div class="card-elevated p-4 flex flex-wrap items-center gap-2.5">
        <div class="relative flex-1 min-w-[220px]">
          <app-icon name="search" [size]="15" class="absolute left-3 top-1/2 -translate-y-1/2 text-content-muted" />
          <input class="input pl-9" placeholder="Search name or email…" [(ngModel)]="search" (ngModelChange)="onFilterChange()" />
        </div>
        <select class="input w-auto" [(ngModel)]="roleFilter" (ngModelChange)="onFilterChange()">
          <option value="">All roles</option>
          @for (r of roles; track r) { <option [value]="r">{{ r | titlecase }}</option> }
        </select>
        <select class="input w-auto" [(ngModel)]="planFilter" (ngModelChange)="onFilterChange()">
          <option value="">All plans</option>
          <option value="free">Free</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
          <option value="lifetime">Lifetime</option>
        </select>
        <select class="input w-auto" [(ngModel)]="statusFilter" (ngModelChange)="onFilterChange()">
          <option value="">All statuses</option>
          <option value="banned">Banned</option>
          <option value="suspended">Suspended</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      @if (selected().size > 0 && perms.canAny('users.moderate','users.subscription.manage','users.delete')) {
        <div class="card-elevated p-3 flex items-center gap-2 flex-wrap bg-primary-50 dark:bg-primary-900/20 border-primary-200 dark:border-primary-800">
          <span class="text-sm font-semibold text-content-primary px-2">{{ selected().size }} selected</span>
          @if (perms.can('users.subscription.manage')) {
            <button type="button" class="btn-secondary btn-xs" [disabled]="bulkBusy()" (click)="bulkGrantPro()">Grant Pro</button>
          }
          @if (perms.can('users.moderate')) {
            <button type="button" class="btn-secondary btn-xs" [disabled]="bulkBusy()" (click)="bulkSuspend()">Suspend</button>
            <button type="button" class="btn-secondary btn-xs" [disabled]="bulkBusy()" (click)="bulkActivate()">Activate</button>
          }
          @if (perms.can('users.delete')) {
            <button type="button" class="btn-danger btn-xs" [disabled]="bulkBusy()" (click)="bulkDelete()">Delete</button>
          }
          <button type="button" class="btn-ghost btn-xs ml-auto" (click)="clearSelection()">Clear</button>
        </div>
      }

      <div class="card-bordered overflow-hidden">
        <div class="overflow-x-auto">
          <table class="data-table">
            <thead>
              <tr>
                <th class="w-8">
                  <label class="checkbox-tap">
                    <input type="checkbox" class="checkbox" [checked]="allSelected()"
                           (change)="toggleSelectAll()" aria-label="Select all users on this page" />
                  </label>
                </th>
                <th>User</th>
                <th>Role</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Joined</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @if (loading()) {
                @for (i of [1,2,3,4,5]; track i) {
                  <tr><td colspan="7" class="px-4 py-3"><div class="skeleton h-6"></div></td></tr>
                }
              } @else if (users().length === 0) {
                <tr><td colspan="7" class="py-10 text-center text-content-muted">No users match these filters.</td></tr>
              } @else {
                @for (u of users(); track u._id) {
                  <tr class="cursor-pointer" (click)="openDetail(u._id)">
                    <td class="px-4 py-2.5" (click)="$event.stopPropagation()">
                      <label class="checkbox-tap">
                        <input type="checkbox" class="checkbox" [checked]="selected().has(u._id)"
                               (change)="toggleSelect(u._id)" [attr.aria-label]="'Select ' + u.name" />
                      </label>
                    </td>
                    <td>
                      <div class="flex items-center gap-2.5">
                        <app-avatar [name]="u.name" size="sm" />
                        <div class="min-w-0">
                          <p class="font-medium text-content-primary truncate">{{ u.name }}</p>
                          <p class="text-xs text-content-muted truncate">{{ u.email }}</p>
                        </div>
                      </div>
                    </td>
                    <td><app-badge [variant]="roleVariant(u.role)" size="sm">{{ u.role | titlecase }}</app-badge></td>
                    <td><app-badge [variant]="u.subscription?.plan === 'free' ? 'neutral' : 'pro'" size="sm">{{ (u.subscription?.plan || 'free') | titlecase }}</app-badge></td>
                    <td>
                      @if (u.isBanned) { <app-badge variant="danger" size="sm">Banned</app-badge> }
                      @else if (u.isSuspended) { <app-badge variant="warning" size="sm">Suspended</app-badge> }
                      @else if (!u.isActive) { <app-badge variant="neutral" size="sm">Inactive</app-badge> }
                      @else { <app-badge variant="success" size="sm">Active</app-badge> }
                    </td>
                    <td class="text-content-muted">{{ u.createdAt | date: 'mediumDate' }}</td>
                    <td class="text-right"><app-icon name="chevron-right" [size]="14" class="text-content-muted" /></td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between px-4 py-3 border-t border-border text-sm">
          <p class="text-content-muted">Page {{ page() }} of {{ totalPages() }}</p>
          <div class="flex gap-2">
            <button type="button" class="btn-secondary btn-xs" [disabled]="page() <= 1" (click)="goPage(page() - 1)">Previous</button>
            <button type="button" class="btn-secondary btn-xs" [disabled]="page() >= totalPages()" (click)="goPage(page() + 1)">Next</button>
          </div>
        </div>
      </div>
    </div>

    @if (detailUserId(); as id) {
      <app-user-detail-drawer [userId]="id" [createMode]="creatingNew()" (close)="closeDetail()" (changed)="load()" />
    }
  `,
})
export class UsersListComponent implements OnInit {
  /**
   * Role chip colour. Previously every non-`user` role rendered as `danger`,
   * so an Editor or Support account looked like a problem. Semantic colour
   * means STATE in this design system — elevated privilege is information,
   * not an alarm — so staff roles use the brand tint and only the two roles
   * that can change billing or delete accounts get a warning tone.
   */
  roleVariant(role: string): 'neutral' | 'primary' | 'warning' {
    if (role === 'user') return 'neutral';
    if (role === 'admin' || role === 'superadmin') return 'warning';
    return 'primary';
  }

  private adminService = inject(AdminService);
  private notify = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly perms = inject(AdminPermissionService);

  readonly roles = ['user', 'premium', 'admin', 'superadmin', 'editor', 'support', 'moderator'];

  readonly users = signal<AdminUser[]>([]);
  readonly loading = signal(true);
  readonly total = signal(0);
  readonly page = signal(1);
  readonly limit = 20;
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.total() / this.limit)));

  search = '';
  roleFilter = '';
  planFilter = '';
  statusFilter = '';

  readonly selected = signal<Set<string>>(new Set());
  readonly allSelected = computed(() => this.users().length > 0 && this.users().every(u => this.selected().has(u._id)));
  readonly bulkBusy = signal(false);

  readonly detailUserId = signal<string | null>(null);
  readonly creatingNew = signal(false);

  private filterDebounce?: ReturnType<typeof setTimeout>;

  /**
   * Filters are driven by the query string as well as by the controls, so
   * a deep link from the command palette (/admin/users?plan=monthly) lands
   * on the filtered table instead of an unfiltered one under a heading
   * that promises otherwise. Subscribed rather than read from the
   * snapshot: the router reuses this component between two /admin/users
   * links, so a snapshot read would silently ignore the second one.
   */
  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((q) => {
        this.search = q.get('search') ?? '';
        this.roleFilter = q.get('role') ?? '';
        this.planFilter = q.get('plan') ?? '';
        this.statusFilter = q.get('status') ?? '';
        this.page.set(1);
        this.load();
        if (q.get('new') === '1' && this.perms.can('users.edit')) this.openCreate();
      });
  }

  onFilterChange(): void {
    clearTimeout(this.filterDebounce);
    this.filterDebounce = setTimeout(() => { this.page.set(1); this.load(); }, 300);
  }

  goPage(p: number): void {
    this.page.set(p);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    const params: Record<string, string> = { page: String(this.page()), limit: String(this.limit) };
    if (this.search) params['search'] = this.search;
    if (this.roleFilter) params['role'] = this.roleFilter;
    if (this.planFilter) params['plan'] = this.planFilter;
    if (this.statusFilter) params['status'] = this.statusFilter;

    this.adminService.getUsers(params).subscribe({
      next: (res) => {
        this.users.set(res.data as unknown as AdminUser[]);
        this.total.set(res.pagination.total);
        this.loading.set(false);
        this.selected.set(new Set());
      },
      error: () => { this.loading.set(false); this.notify.error('Failed to load users', 'Please try again.'); },
    });
  }

  toggleSelect(id: string): void {
    const next = new Set(this.selected());
    next.has(id) ? next.delete(id) : next.add(id);
    this.selected.set(next);
  }

  toggleSelectAll(): void {
    if (this.allSelected()) { this.selected.set(new Set()); return; }
    this.selected.set(new Set(this.users().map(u => u._id)));
  }

  clearSelection(): void { this.selected.set(new Set()); }

  openDetail(id: string): void { this.creatingNew.set(false); this.detailUserId.set(id); }
  openCreate(): void { this.creatingNew.set(true); this.detailUserId.set('new'); }
  closeDetail(): void { this.detailUserId.set(null); }

  private async bulkRun(label: string, action: (id: string) => Promise<unknown>): Promise<void> {
    this.bulkBusy.set(true);
    const ids = Array.from(this.selected());
    const results = await Promise.allSettled(ids.map(action));
    const failed = results.filter(r => r.status === 'rejected').length;
    this.bulkBusy.set(false);
    if (failed) this.notify.error(`${label}: ${failed} failed`, `${ids.length - failed} succeeded.`);
    else this.notify.success(label, `Applied to ${ids.length} user(s).`);
    this.load();
  }

  bulkGrantPro(): void {
    this.bulkRun('Grant Pro', id => firstValueFrom(this.adminService.grantPro(id, { plan: 'monthly' })));
  }
  bulkSuspend(): void {
    this.bulkRun('Suspend', id => firstValueFrom(this.adminService.suspendUser(id, 24, 'Bulk admin action')));
  }
  bulkActivate(): void {
    this.bulkRun('Activate', id => firstValueFrom(this.adminService.unsuspendUser(id)));
  }
  bulkDelete(): void {
    if (!confirm(`Delete ${this.selected().size} user(s)? This cannot be undone.`)) return;
    this.bulkRun('Delete', id => firstValueFrom(this.adminService.deleteUser(id)));
  }
}
