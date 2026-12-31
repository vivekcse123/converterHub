import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DashboardStatsService } from '../../../../core/services/dashboard-stats.service';
import { IconComponent } from '../../../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { SkeletonComponent } from '../../../../shared/components/skeleton/skeleton.component';
import { StatTileComponent } from '../../../../shared/components/stat-tile/stat-tile.component';
import { formatBytes } from '../../../../shared/utils/format.util';

/**
 * Usage analytics, entirely from GET /api/dashboard/stats.
 *
 * Charts are inline SVG with a viewBox rather than a charting dependency:
 * they scale to any width, need no JS resize handling, and add nothing to the
 * bundle. An account with no activity gets an empty state — never a demo
 * series, which on an analytics page would be indistinguishable from a lie.
 */
@Component({
  selector: 'app-dashboard-analytics',
  standalone: true,
  imports: [RouterLink, IconComponent, EmptyStateComponent, SkeletonComponent, StatTileComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-analytics.component.html',
})
export class DashboardAnalyticsComponent implements OnInit {
  readonly stats = inject(DashboardStatsService);
  readonly range = signal<30 | 12>(30);
  readonly formatBytes = formatBytes;
  readonly skeletonRows = [1, 2, 3];

  ngOnInit(): void { this.stats.load(); }

  readonly hasActivity = computed(() => (this.stats.stats()?.conversions.total ?? 0) > 0);

  /** Daily series mapped to bar geometry in a 0..100 x 0..40 viewBox. */
  readonly dailyBars = computed(() => {
    const d = this.stats.stats()?.analytics.daily ?? [];
    const max = Math.max(1, ...d.map((p) => p.count));
    const gap = 0.6;
    const w = d.length ? (100 - gap * (d.length - 1)) / d.length : 0;
    return d.map((p, i) => ({
      ...p,
      x: i * (w + gap),
      w,
      h: (p.count / max) * 40,
      y: 40 - (p.count / max) * 40,
      label: `${p.date}: ${p.count} ${p.count === 1 ? 'conversion' : 'conversions'}`,
    }));
  });

  readonly monthlyBars = computed(() => {
    const m = this.stats.stats()?.analytics.monthly ?? [];
    const max = Math.max(1, ...m.map((p) => p.count));
    const gap = 1.4;
    const w = m.length ? (100 - gap * (m.length - 1)) / m.length : 0;
    return m.map((p, i) => ({
      ...p,
      x: i * (w + gap),
      w,
      h: (p.count / max) * 40,
      y: 40 - (p.count / max) * 40,
      short: p.month.slice(5),
      label: `${p.month}: ${p.count} ${p.count === 1 ? 'conversion' : 'conversions'}`,
    }));
  });

  readonly dailyPeak = computed(() => Math.max(0, ...this.dailyBars().map((b) => b.count)));
  readonly monthlyPeak = computed(() => Math.max(0, ...this.monthlyBars().map((b) => b.count)));
  readonly last30Total = computed(() => this.dailyBars().reduce((s, b) => s + b.count, 0));

  /** Tool usage as a share of the top tool, for the horizontal bars. */
  readonly toolBars = computed(() => {
    const t = this.stats.stats()?.analytics.topTools ?? [];
    const max = Math.max(1, ...t.map((x) => x.count));
    return t.map((x) => ({ ...x, pct: (x.count / max) * 100, label: this.toolLabel(x.tool) }));
  });

  readonly successRate = computed(() => {
    const c = this.stats.stats()?.conversions;
    if (!c || c.total === 0) return null;
    const finished = c.completed + c.failed;
    if (finished === 0) return null;
    return Math.round((c.completed / finished) * 100);
  });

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

  avgSeconds(ms: number | null): string {
    if (ms === null) return '—';
    return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`;
  }
}
