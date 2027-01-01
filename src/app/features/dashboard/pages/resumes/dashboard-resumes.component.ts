import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../../../core/services/notification.service';
import { ProjectsPinService } from '../../../../core/services/projects-pin.service';
import { ConfirmDialogService } from '../../../../shared/components/confirm-dialog/confirm-dialog.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ResumeStoreService } from '../../../resume-builder/services/resume-store.service';
import { RESUME_TEMPLATES } from '../../../resume-builder/data/resume-templates.data';
import { formatRelativeTime } from '../../../../shared/utils/format.util';

type SortKey = 'recent' | 'name';

/**
 * My Resumes.
 *
 * Resumes are stored in this browser, not on the server — there is no Resume
 * collection in MongoDB; the backend tracks only a download log and a synced
 * count. So this page reads ResumeStoreService, the same store the builder
 * writes to, and every action here is the same call the builder makes. That
 * also means the list is per-device, which the page says plainly rather than
 * implying a cloud library that does not exist.
 */
@Component({
  selector: 'app-dashboard-resumes',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-resumes.component.html',
})
export class DashboardResumesComponent {
  readonly store = inject(ResumeStoreService);
  readonly pins = inject(ProjectsPinService);
  private readonly router = inject(Router);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);

  readonly query = signal('');
  readonly sort = signal<SortKey>('recent');
  readonly renamingId = signal<string | null>(null);

  readonly formatRelativeTime = formatRelativeTime;

  private readonly templateNames = new Map(RESUME_TEMPLATES.map((t) => [t.id, t.name]));

  readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    const list = this.store.resumes().filter((r) =>
      !q || (r.name ?? '').toLowerCase().includes(q) || (r.personal?.fullName ?? '').toLowerCase().includes(q)
    );
    return this.sort() === 'name'
      ? [...list].sort((a, b) => (a.name || '').localeCompare(b.name || ''))
      : [...list].sort((a, b) => b.updatedAt - a.updatedAt);
  });

  templateName(id: string): string {
    return this.templateNames.get(id as never) ?? id;
  }

  /** Builder reads the active id from the store, so set it then navigate. */
  open(id: string): void {
    this.store.setActive(id);
    this.router.navigate(['/resume-builder']);
  }

  duplicate(id: string, name: string): void {
    this.store.duplicateResume(id);
    this.notify.success('Duplicated', `A copy of "${name || 'Untitled'}" was created.`);
  }

  async remove(id: string, name: string): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Delete this resume?',
      message: `"${name || 'Untitled'}" will be permanently deleted from this browser. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      icon: '🗑️',
    });
    if (!ok) return;
    this.store.deleteResume(id);
    this.notify.success('Deleted', 'The resume was removed.');
  }

  startRename(id: string): void { this.renamingId.set(id); }

  commitRename(id: string, value: string): void {
    const name = value.trim();
    if (name) this.store.renameResume(id, name);
    this.renamingId.set(null);
  }

  isPinned(id: string): boolean { return this.pins.isPinned('resume', id); }

  togglePin(id: string, name: string): void {
    this.pins.toggle({
      type: 'resume', id, label: name || 'Untitled Resume',
      route: '/resume-builder', icon: 'file-text',
    });
  }
}
