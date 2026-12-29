import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { PANEL_STYLES, PanelScrollMemoryDirective } from './panel-scroll';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { CdkScrollableModule } from '@angular/cdk/scrolling';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import {
  PortfolioSection, PortfolioSectionType, SECTION_CATALOGUE, sectionMeta,
} from '../../models/portfolio.model';
import { sectionHasContent } from '../../themes/shared/theme-helpers';
import { PfSwitchComponent } from '../fields/fields';

/**
 * The content-management rail: every section on the site, in page order, with
 * add / reorder / enable / delete in one place.
 *
 * Reordering is real drag-and-drop (CDK) *and* keyboard-operable move buttons —
 * drag alone would have made page order unreachable without a pointer, which is
 * a functional lock-out rather than a cosmetic gap.
 *
 * A section that is enabled but still empty is flagged here, because the
 * published page deliberately omits empty sections and a user with no signal
 * would read that as a bug.
 */
@Component({
  selector: 'app-section-list',
  standalone: true,
  imports: [DragDropModule, CdkScrollableModule, PfSwitchComponent, PanelScrollMemoryDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col flex-1 min-h-0', 'data-pf-pane': 'content' },
  template: `
    @if (store.portfolio(); as p) {
      <div class="flex flex-col flex-1 min-h-0">

        <div class="px-3.5 pt-3.5 pb-2 shrink-0">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sections</h2>
            <span class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{{ enabledCount() }}/{{ p.sections.length }} live</span>
          </div>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll px-2.5 pb-3"
             cdkScrollable pfScrollMemory="section-list">
          <ul cdkDropList (cdkDropListDropped)="onDrop($event, p.sections)" class="grid gap-1.5">
            @for (section of p.sections; track section.id; let i = $index; let first = $first; let last = $last) {
              <li cdkDrag [cdkDragData]="section"
                  class="rounded-xl border transition-colors"
                  [class]="isSelected(section)
                    ? 'border-primary-400 dark:border-primary-600 bg-primary-50/70 dark:bg-primary-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'">

                <div class="flex items-center gap-1 p-1.5">
                  <span cdkDragHandle
                        class="w-6 h-8 grid place-items-center shrink-0 cursor-grab active:cursor-grabbing text-slate-400 dark:text-slate-500"
                        aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="currentColor" class="w-3.5 h-3.5">
                      <circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/>
                      <circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/>
                      <circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>
                    </svg>
                  </span>

                  <button type="button" class="flex-1 min-w-0 text-left py-1.5 pr-1"
                          [attr.aria-current]="isSelected(section) ? 'true' : null"
                          (click)="store.selectSection(section.id)">
                    <span class="flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
                           stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"
                           class="w-3.5 h-3.5 shrink-0"
                           [class]="section.enabled ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400 dark:text-slate-500'">
                        <path [attr.d]="icon(section.type)"/>
                      </svg>
                      <span class="text-[12.5px] font-semibold truncate"
                            [class]="section.enabled ? 'text-slate-800 dark:text-slate-100' : 'text-slate-500 dark:text-slate-400'">
                        {{ label(section) }}
                      </span>
                    </span>
                    @if (section.enabled && !hasContent(section)) {
                      <span class="mt-1 inline-flex items-center gap-1 text-[10.5px] font-medium text-amber-700 dark:text-amber-400">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3 h-3" aria-hidden="true">
                          <path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>
                        </svg>
                        Empty — hidden until you add content
                      </span>
                    }
                  </button>

                  <div class="flex items-center gap-0.5 shrink-0">
                    <button type="button" class="w-7 h-7 grid place-items-center rounded-md text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                            [attr.aria-label]="'Move ' + label(section) + ' up'" [disabled]="first"
                            (click)="store.moveSection(section.id, -1)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" class="w-3 h-3"><path d="M18 15l-6-6-6 6"/></svg>
                    </button>
                    <button type="button" class="w-7 h-7 grid place-items-center rounded-md text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                            [attr.aria-label]="'Move ' + label(section) + ' down'" [disabled]="last"
                            (click)="store.moveSection(section.id, 1)">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" class="w-3 h-3"><path d="M6 9l6 6 6-6"/></svg>
                    </button>
                  </div>
                </div>

                <div class="flex items-center justify-between gap-2 px-2.5 pb-2 pt-0.5">
                  <label class="switch-field">
                    <input type="checkbox" role="switch" class="switch switch-sm"
                           [checked]="section.enabled"
                           [attr.aria-label]="'Show ' + label(section) + ' on site'"
                           (change)="store.toggleSectionEnabled(section.id)">
                    <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {{ section.enabled ? 'Visible' : 'Hidden' }}
                    </span>
                  </label>

                  <div class="flex items-center gap-0.5">
                    @if (!isSingular(section.type)) {
                      <button type="button" class="w-7 h-7 grid place-items-center rounded-md text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                              [attr.aria-label]="'Duplicate ' + label(section)"
                              (click)="store.duplicateSection(section.id)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" class="w-3.5 h-3.5"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/></svg>
                      </button>
                    }
                    @if (removable(section, p.sections)) {
                      <button type="button" class="w-7 h-7 grid place-items-center rounded-md text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                              [attr.aria-label]="'Delete ' + label(section)"
                              (click)="confirmRemove.set(section.id)">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>
                      </button>
                    }
                  </div>
                </div>

                @if (confirmRemove() === section.id) {
                  <div class="px-2.5 pb-2.5" role="alertdialog" aria-label="Confirm delete">
                    <div class="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 p-2.5">
                      <p class="text-[11.5px] text-red-800 dark:text-red-200 mb-2">Delete this section and its content?</p>
                      <div class="flex gap-1.5">
                        <button type="button" class="text-[11.5px] font-bold px-2.5 py-1.5 min-h-[30px] rounded-md bg-red-600 hover:bg-red-700 text-white transition-colors"
                                (click)="remove(section.id)">Delete</button>
                        <button type="button" class="text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[30px] rounded-md text-red-800 dark:text-red-200 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                                (click)="confirmRemove.set(null)">Cancel</button>
                      </div>
                    </div>
                  </div>
                }
              </li>
            }
          </ul>

          <!-- ── Add section ── -->
          <div class="mt-2.5">
            @if (!addOpen()) {
              <button type="button" (click)="addOpen.set(true)"
                      class="w-full inline-flex items-center justify-center gap-1.5 text-[12.5px] font-semibold px-3 py-2.5 min-h-[40px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true" class="w-3.5 h-3.5"><path d="M12 5v14M5 12h14"/></svg>
                Add section
              </button>
            } @else {
              <div class="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                <div class="flex items-center justify-between px-3 py-2 border-b border-slate-200 dark:border-slate-800">
                  <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Add a section</p>
                  <button type="button" aria-label="Close" (click)="addOpen.set(false)"
                          class="w-6 h-6 grid place-items-center rounded text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5"><path d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>
                <div class="max-h-[300px] overflow-y-auto p-1.5 grid gap-0.5">
                  @for (meta of addable(); track meta.type) {
                    <button type="button" (click)="add(meta.type)"
                            class="flex items-start gap-2.5 p-2 rounded-lg text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
                           aria-hidden="true" class="w-4 h-4 mt-0.5 shrink-0 text-primary-600 dark:text-primary-400">
                        <path [attr.d]="meta.icon"/>
                      </svg>
                      <span class="min-w-0">
                        <span class="block text-[12.5px] font-semibold text-slate-800 dark:text-slate-100">{{ meta.label }}</span>
                        <span class="block text-[11px] text-slate-500 dark:text-slate-400">{{ meta.blurb }}</span>
                      </span>
                    </button>
                  } @empty {
                    <p class="p-3 text-[12px] text-slate-500 dark:text-slate-400">
                      Every section type is already on your site.
                    </p>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
  styles: [PANEL_STYLES, `
    /* CDK gives the dragged node a detached preview; these keep it legible
       instead of letting it inherit a transparent background mid-flight. */
    .cdk-drag-preview {
      border-radius: 12px;
      box-shadow: 0 12px 28px -8px rgba(11, 16, 32, .35);
      opacity: .96;
    }
    .cdk-drag-placeholder { opacity: .35; }
    .cdk-drag-animating { transition: transform 180ms cubic-bezier(0, 0, .2, 1); }
    @media (prefers-reduced-motion: reduce) { .cdk-drag-animating { transition: none; } }
  `],
})
export class SectionListComponent {
  readonly store = inject(PortfolioStoreService);

  readonly addOpen = signal(false);
  readonly confirmRemove = signal<string | null>(null);

  readonly enabledCount = computed(() =>
    (this.store.portfolio()?.sections ?? []).filter(s => s.enabled).length);

  readonly addable = computed(() => {
    const available = new Set(this.store.availableSectionTypes());
    return SECTION_CATALOGUE.filter(m => available.has(m.type));
  });

  isSelected(section: PortfolioSection): boolean {
    return this.store.selectedSectionId() === section.id;
  }

  label(section: PortfolioSection): string {
    const custom = (section.config as { heading?: string })?.heading?.trim();
    return custom || sectionMeta(section.type).label;
  }

  icon(type: PortfolioSectionType): string { return sectionMeta(type).icon; }
  isSingular(type: PortfolioSectionType): boolean { return sectionMeta(type).singular; }
  hasContent(section: PortfolioSection): boolean { return sectionHasContent(section); }

  removable(section: PortfolioSection, all: PortfolioSection[]): boolean {
    if (section.type !== 'hero') return true;
    return all.filter(s => s.type === 'hero').length > 1;
  }

  add(type: PortfolioSectionType): void {
    this.store.addSection(type);
    this.addOpen.set(false);
  }

  remove(id: string): void {
    this.store.removeSection(id);
    this.confirmRemove.set(null);
  }

  onDrop(event: CdkDragDrop<PortfolioSection[]>, sections: PortfolioSection[]): void {
    if (event.previousIndex === event.currentIndex) return;
    const next = [...sections];
    moveItemInArray(next, event.previousIndex, event.currentIndex);
    this.store.reorderSections(next);
  }
}
