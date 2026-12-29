import { Component, ChangeDetectionStrategy, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PortfolioStoreService } from '../../services/portfolio-store.service';

/**
 * The workspace top bar.
 *
 * Laid out so it cannot overflow a 320px viewport: a single `min-w-0` flex row
 * where the only always-visible items are the back link, the save pill and the
 * publish button, with everything else revealed at `sm` and up. The previous
 * header pushed 10px past the viewport at 320px because its button cluster had
 * no shrink budget.
 */
@Component({
  selector: 'app-editor-topbar',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <header class="h-14 shrink-0 flex items-center gap-1.5 px-2 sm:px-3 min-w-0
                   border-b border-slate-200 dark:border-slate-800
                   bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl">

      <a routerLink="/dashboard"
         class="shrink-0 w-9 h-9 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
         aria-label="Back to dashboard" title="Back to dashboard">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M15 19l-7-7 7-7"/></svg>
      </a>

      <!-- Title + save state. Truncates rather than pushing the row wider. -->
      <div class="min-w-0 flex-1">
        <p class="text-[12.5px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
          {{ store.template().name }}
        </p>
        <span class="inline-flex items-center gap-1.5 text-[10.5px] font-semibold" [class]="saveClass()">
          <span class="w-[5px] h-[5px] rounded-full shrink-0" [class]="dotClass()"></span>
          <span class="truncate">{{ saveLabel() }}</span>
        </span>
      </div>

      <!-- Undo / redo -->
      <div class="hidden sm:flex items-center gap-0.5 shrink-0">
        <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo"
                [disabled]="!store.canUndo()" (click)="store.undo()"
                class="w-9 h-9 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M3 10h10a5 5 0 010 10H9M3 10l4-4M3 10l4 4"/></svg>
        </button>
        <button type="button" title="Redo (Ctrl+Shift+Z)" aria-label="Redo"
                [disabled]="!store.canRedo()" (click)="store.redo()"
                class="w-9 h-9 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-30 disabled:pointer-events-none transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M21 10H11a5 5 0 000 10h4M21 10l-4-4M21 10l-4 4"/></svg>
        </button>
      </div>

      <!-- Templates -->
      <a routerLink="/portfolio/templates"
         class="hidden md:inline-flex items-center gap-1.5 shrink-0 text-[12px] font-semibold px-3 py-2 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-3.5 h-3.5" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
        Templates
      </a>

      <!-- Full-screen preview -->
      <button type="button" (click)="previewToggle.emit()"
              class="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 sm:px-3 py-2 min-h-[36px] rounded-lg border transition-colors"
              [class]="previewMode()
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" class="w-3.5 h-3.5" aria-hidden="true">
          @if (previewMode()) { <path d="M6 6l12 12M18 6L6 18"/> }
          @else { <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/> }
        </svg>
        <span class="hidden sm:inline">{{ previewMode() ? 'Exit' : 'Preview' }}</span>
      </button>

      <!-- Publish -->
      @if (store.isPublished() && !store.hasUnpublishedChanges()) {
        <a [href]="'/p/' + (store.portfolio()?.username || '')" target="_blank" rel="noopener"
           class="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-bold px-2.5 sm:px-3.5 py-2 min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="w-3.5 h-3.5" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
          <span class="hidden sm:inline">Live</span>
        </a>
      } @else {
        <button type="button" (click)="publish.emit()" [disabled]="publishing()"
                class="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-bold px-2.5 sm:px-3.5 py-2 min-h-[36px] rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white transition-colors">
          @if (publishing()) {
            <span class="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true"></span>
          }
          {{ publishLabel() }}
        </button>
      }
    </header>
  `,
})
export class EditorTopbarComponent {
  readonly previewMode = input(false);
  readonly publishing = input(false);

  readonly previewToggle = output<void>();
  readonly publish = output<void>();

  readonly store = inject(PortfolioStoreService);

  readonly publishLabel = computed(() =>
    this.store.hasUnpublishedChanges() ? 'Update' : 'Publish');

  saveLabel(): string {
    if (!this.store.portfolio()?.username) return 'Claim a URL to save';
    switch (this.store.saveState()) {
      case 'saving': return 'Saving…';
      case 'saved': return 'All changes saved';
      case 'error': return 'Save failed';
      default: return 'Autosave on';
    }
  }

  saveClass(): string {
    if (!this.store.portfolio()?.username) return 'text-amber-600 dark:text-amber-400';
    switch (this.store.saveState()) {
      case 'saving': return 'text-amber-600 dark:text-amber-400';
      case 'saved': return 'text-emerald-600 dark:text-emerald-400';
      case 'error': return 'text-red-600 dark:text-red-400';
      default: return 'text-slate-500 dark:text-slate-400';
    }
  }

  dotClass(): string {
    if (!this.store.portfolio()?.username) return 'bg-amber-500';
    switch (this.store.saveState()) {
      case 'saving': return 'bg-amber-500 animate-pulse';
      case 'saved': return 'bg-emerald-500';
      case 'error': return 'bg-red-500';
      default: return 'bg-slate-400';
    }
  }
}
