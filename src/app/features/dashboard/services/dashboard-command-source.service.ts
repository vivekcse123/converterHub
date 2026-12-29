import { DestroyRef, Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { CommandItem, CommandPaletteService } from '../../../core/services/command-palette.service';
import { TOOLS } from '../../../core/models/tool.model';
import { formatRelativeTime } from '../../../shared/utils/format.util';
import { ResumeStoreService } from '../../resume-builder/services/resume-store.service';
import { PortfolioStoreService } from '../../portfolio-builder/services/portfolio-store.service';

interface ConversionHistoryItem {
  _id: string;
  tool: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  outputFile?: { fileName?: string; url?: string };
  createdAt: string;
}

const MAX_RESUMES = 4;
const MAX_CONVERSIONS = 4;

/**
 * Backend tool slugs that predate the current tool pages, so a slug→route
 * lookup in TOOLS misses them. Everything else maps by id.
 */
const TOOL_SLUG_ALIASES: Record<string, string> = {
  'pdf-merge': 'pdf-editor',
  'pdf-split': 'pdf-editor',
  'pdf-compress': 'pdf-editor',
  'image-resize': 'image-editor',
  'image-compress': 'image-editor',
  'image-convert': 'image-editor',
  'create-zip': 'compress',
};

const TOOLS_BY_ID = new Map(TOOLS.map((t) => [t.id, t]));

/**
 * Feeds the shared command palette the customer-side rows that only exist
 * as data: the resumes this person actually has, the files they actually
 * converted, their actual published portfolio.
 *
 * It lives in the dashboard feature, not in `CommandPaletteService`, for
 * two reasons. The resume and portfolio stores sit in lazily-loaded
 * chunks, so importing them from a root service would pull them (and
 * their models) into the initial bundle and instantiate them inside the
 * admin panel, which has no use for either. And nothing here is allowed
 * to invent a row: if the history request fails or the user has no
 * portfolio, the corresponding commands are simply absent — a palette
 * that lists a resume you do not have is worse than one that lists none.
 *
 * Provided by `DashboardShellComponent`, so its registration lives exactly
 * as long as the dashboard shell does.
 */
@Injectable()
export class DashboardCommandSourceService {
  private readonly palette = inject(CommandPaletteService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly resumeStore = inject(ResumeStoreService);
  private readonly portfolioStore = inject(PortfolioStoreService);

  private readonly conversions = signal<ConversionHistoryItem[]>([]);
  private historyRequested = false;

  constructor() {
    const unregister = this.palette.registerSource(this.items);
    inject(DestroyRef).onDestroy(unregister);

    // Fetched on first open rather than on dashboard load: most sessions
    // never open the palette, and the dashboard home already pays for its
    // own copy of this list.
    effect(() => {
      if (!this.palette.isOpen() || this.historyRequested) return;
      this.historyRequested = true;
      this.loadHistory();
      void this.portfolioStore.load();
    });
  }

  private readonly items = computed<CommandItem[]>(() => [
    ...this.createCommands(),
    ...this.recentResumes(),
    ...this.recentConversions(),
    ...this.portfolioCommands(),
  ]);

  /**
   * "Create a new resume" has to actually create one. Routing to
   * /resume-builder alone reopens whatever resume was last active, which
   * is the opposite of what the command says.
   */
  private createCommands(): CommandItem[] {
    return [{
      id: 'create-resume',
      label: 'Create a new resume',
      description: 'Starts a blank resume and opens the builder',
      icon: 'file-text',
      group: 'Create',
      keywords: ['new resume', 'add resume', 'blank', 'cv', 'start'],
      pinnable: false,
      run: () => {
        this.resumeStore.createResume();
        void this.router.navigateByUrl('/resume-builder');
      },
    }];
  }

  private recentResumes(): CommandItem[] {
    return [...this.resumeStore.resumes()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, MAX_RESUMES)
      .map((r): CommandItem => ({
        id: `resume-${r.id}`,
        label: r.name || 'Untitled Resume',
        description: `Resume · edited ${formatRelativeTime(r.updatedAt)}`,
        icon: 'file-text',
        group: 'Recent',
        keywords: ['resume', 'cv', 'continue', 'edit'],
        pinnable: false,
        run: () => {
          this.resumeStore.setActive(r.id);
          void this.router.navigateByUrl('/resume-builder');
        },
      }));
  }

  private recentConversions(): CommandItem[] {
    return this.conversions()
      .slice(0, MAX_CONVERSIONS)
      .map((c): CommandItem | null => {
        const tool = TOOLS_BY_ID.get(TOOL_SLUG_ALIASES[c.tool] ?? c.tool);
        if (!tool) return null;   // a retired tool has no page left to send anyone to
        const name = c.outputFile?.fileName;
        return {
          id: `conversion-${c._id}`,
          label: name || tool.title,
          description: `${tool.title} · ${formatRelativeTime(c.createdAt)}`,
          icon: 'refresh',
          group: 'Recent',
          route: tool.route,
          keywords: ['conversion', 'converted', 'again', tool.id],
          pinnable: false,
        };
      })
      .filter((c): c is CommandItem => !!c);
  }

  private portfolioCommands(): CommandItem[] {
    const p = this.portfolioStore.portfolio();
    if (!p?.username || p.status !== 'published') return [];
    return [{
      id: 'portfolio-live',
      label: 'View my live portfolio',
      description: `/p/${p.username}`,
      icon: 'external-link',
      group: 'Actions',
      route: `/p/${p.username}`,
      keywords: ['public', 'live', 'published', 'preview', 'share', p.username],
    }];
  }

  private loadHistory(): void {
    if (!this.auth.isLoggedIn()) return;
    this.api.getCached<{ data?: ConversionHistoryItem[] }>('history?page=1&limit=6', 60_000).subscribe({
      next: (res) => this.conversions.set(res.data ?? []),
      error: () => this.conversions.set([]),   // no history row rather than a fake one
    });
  }
}
