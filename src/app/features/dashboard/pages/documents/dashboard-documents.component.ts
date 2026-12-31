import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/services/api.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ConfirmDialogService } from '../../../../shared/components/confirm-dialog/confirm-dialog.service';
import { BadgeComponent } from '../../../../shared/components/badge/badge.component';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { formatBytes, formatRelativeTime } from '../../../../shared/utils/format.util';

interface DocumentItem {
  _id: string;
  tool: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  outputFile?: { fileName?: string; size?: number; url?: string };
  originalFile?: { fileName?: string; size?: number };
  errorMessage?: string;
  processingTimeMs?: number;
  createdAt: string;
}

interface HistoryResponse {
  data: DocumentItem[];
  pagination: { total: number; page: number; limit: number; pages: number };
}

/**
 * My Documents — every file this account has put through a converter.
 *
 * Backed by ConversionHistory, which is also what the overview cards and the
 * analytics page count. Rows are not invented and not padded: an account with
 * no conversions sees an empty state, not a placeholder table.
 *
 * Deleting removes the history row via DELETE /api/history/:id. That is a real
 * deletion, so it goes through the shared confirm dialog first.
 */
@Component({
  selector: 'app-dashboard-documents',
  standalone: true,
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent, EmptyStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-documents.component.html',
})
export class DashboardDocumentsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);

  readonly items = signal<DocumentItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly page = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly deleting = signal<string | null>(null);

  /** 'all' plus whichever statuses are actually present — never a dead filter. */
  readonly statusFilter = signal<'all' | DocumentItem['status']>('all');
  readonly availableStatuses = computed(() => {
    const present = new Set(this.items().map((i) => i.status));
    return (['completed', 'failed', 'processing', 'pending', 'cancelled'] as const)
      .filter((s) => present.has(s));
  });
  readonly visible = computed(() => {
    const f = this.statusFilter();
    return f === 'all' ? this.items() : this.items().filter((i) => i.status === f);
  });

  readonly skeletonRows = [1, 2, 3, 4, 5];
  readonly formatBytes = formatBytes;
  readonly formatRelativeTime = formatRelativeTime;

  ngOnInit(): void { this.fetch(1); }

  fetch(page: number): void {
    this.loading.set(true);
    this.error.set(false);
    this.api.get<HistoryResponse>(`history?page=${page}&limit=20`).subscribe({
      next: (res) => {
        this.items.set(res.data ?? []);
        this.page.set(res.pagination?.page ?? page);
        this.totalPages.set(res.pagination?.pages ?? 1);
        this.total.set(res.pagination?.total ?? (res.data?.length ?? 0));
        this.loading.set(false);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  async remove(item: DocumentItem): Promise<void> {
    const name = item.outputFile?.fileName || this.toolLabel(item.tool);
    const ok = await this.confirm.open({
      title: 'Delete this record?',
      message: `"${name}" will be removed from your history. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      icon: '🗑️',
    });
    if (!ok) return;

    this.deleting.set(item._id);
    this.api.delete(`history/${item._id}`).subscribe({
      next: () => {
        this.items.update((list) => list.filter((i) => i._id !== item._id));
        this.total.update((t) => Math.max(0, t - 1));
        this.deleting.set(null);
        this.notify.success('Deleted', 'The record was removed from your history.');
      },
      error: () => {
        this.deleting.set(null);
        this.notify.error('Could not delete', 'Please try again in a moment.');
      },
    });
  }

  /**
   * "pdf-to-word" -> "PDF to Word". Acronyms are upper-cased and the small
   * connector words stay lower-case, otherwise every label reads "PDF To Word".
   */
  toolLabel(tool: string): string {
    const ACRONYMS = ['pdf', 'ai', 'csv', 'xml', 'ocr', 'svg', 'gif', 'jpg', 'png', 'epub', 'html', 'pptx', 'heic', 'pdfa', 'txt', 'json'];
    const MINOR = ['to', 'and', 'of', 'a', 'from'];
    return tool
      .split('-')
      .map((w, i) => {
        if (ACRONYMS.includes(w)) return w.toUpperCase();
        if (i > 0 && MINOR.includes(w)) return w;
        return w.charAt(0).toUpperCase() + w.slice(1);
      })
      .join(' ');
  }

  statusVariant(status: DocumentItem['status']): 'success' | 'warning' | 'danger' | 'info' {
    if (status === 'completed') return 'success';
    if (status === 'failed' || status === 'cancelled') return 'danger';
    return 'info';
  }
}
