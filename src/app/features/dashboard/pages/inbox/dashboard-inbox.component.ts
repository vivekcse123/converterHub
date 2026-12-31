import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../../core/services/api.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { DashboardStatsService } from '../../../../core/services/dashboard-stats.service';
import { ConfirmDialogService } from '../../../../shared/components/confirm-dialog/confirm-dialog.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { formatRelativeTime } from '../../../../shared/utils/format.util';

interface PortfolioMessage {
  _id: string;
  name: string;
  email: string;
  subject?: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

interface MessagesResponse { data: { messages: PortfolioMessage[] } }

/**
 * Enquiries sent through the contact form on the user's published portfolio.
 *
 * These were already being stored — PortfolioMessage has existed, with a
 * `readAt` field and an owner-inbox index, and GET /api/portfolio/messages has
 * been live — but nothing in the app ever rendered them. A visitor could send
 * an enquiry and the owner had no way to see it. The model's own comment says
 * persisting the message is what stops it "being dropped into a void"; without
 * this page that is precisely where it went.
 *
 * Email delivery is best-effort by design (email.service.js returns silently
 * when SMTP is unconfigured), so this list is the authoritative copy.
 */
@Component({
  selector: 'app-dashboard-inbox',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, EmptyStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-inbox.component.html',
})
export class DashboardInboxComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly notify = inject(NotificationService);
  private readonly confirm = inject(ConfirmDialogService);
  private readonly stats = inject(DashboardStatsService);

  readonly messages = signal<PortfolioMessage[]>([]);
  readonly loading = signal(true);
  readonly error = signal(false);
  readonly expandedId = signal<string | null>(null);
  readonly busyId = signal<string | null>(null);
  readonly showUnreadOnly = signal(false);

  readonly unreadCount = computed(() => this.messages().filter((m) => !m.readAt).length);
  readonly visible = computed(() =>
    this.showUnreadOnly() ? this.messages().filter((m) => !m.readAt) : this.messages()
  );

  readonly skeletonRows = [1, 2, 3];
  readonly formatRelativeTime = formatRelativeTime;

  ngOnInit(): void { this.fetch(); }

  fetch(): void {
    this.loading.set(true);
    this.error.set(false);
    this.api.get<MessagesResponse>('portfolio/messages?limit=100').subscribe({
      next: (res) => {
        this.messages.set(res.data?.messages ?? []);
        this.loading.set(false);
      },
      error: () => { this.error.set(true); this.loading.set(false); },
    });
  }

  /** Expanding an unread enquiry marks it read, the way an inbox should. */
  toggle(msg: PortfolioMessage): void {
    const opening = this.expandedId() !== msg._id;
    this.expandedId.set(opening ? msg._id : null);
    if (opening && !msg.readAt) this.setRead(msg, true);
  }

  setRead(msg: PortfolioMessage, read: boolean): void {
    this.busyId.set(msg._id);
    this.api.patch<{ data: { message: PortfolioMessage } }>(
      `portfolio/messages/${msg._id}/read`, { read }
    ).subscribe({
      next: (res) => {
        const updated = res.data?.message;
        this.messages.update((list) =>
          list.map((m) => (m._id === msg._id ? { ...m, readAt: updated?.readAt ?? (read ? new Date().toISOString() : null) } : m))
        );
        this.busyId.set(null);
        // The sidebar badge and the overview card both read the unread count.
        this.stats.load(true);
      },
      error: () => {
        this.busyId.set(null);
        this.notify.error('Could not update', 'Please try again in a moment.');
      },
    });
  }

  async remove(msg: PortfolioMessage): Promise<void> {
    const ok = await this.confirm.open({
      title: 'Delete this enquiry?',
      message: `The message from ${msg.name} (${msg.email}) will be removed from your inbox.`,
      confirmLabel: 'Delete',
      danger: true,
      icon: '🗑️',
    });
    if (!ok) return;

    this.busyId.set(msg._id);
    this.api.delete(`portfolio/messages/${msg._id}`).subscribe({
      next: () => {
        this.messages.update((list) => list.filter((m) => m._id !== msg._id));
        this.busyId.set(null);
        this.stats.load(true);
        this.notify.success('Deleted', 'The enquiry was removed.');
      },
      error: () => {
        this.busyId.set(null);
        this.notify.error('Could not delete', 'Please try again in a moment.');
      },
    });
  }

  /** mailto: with the subject pre-filled — the only reply path that exists. */
  replyHref(msg: PortfolioMessage): string {
    const subject = msg.subject ? `Re: ${msg.subject}` : 'Re: your enquiry';
    return `mailto:${encodeURIComponent(msg.email)}?subject=${encodeURIComponent(subject)}`;
  }
}
