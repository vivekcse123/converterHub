import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { AdBannerComponent } from '../ad-banner/ad-banner.component';
import { ToolInfoSectionComponent } from '../tool-info-section/tool-info-section.component';
import { TOOLS } from '../../../core/models/tool.model';
import { TOOL_ICONS } from '../../data/tool-icons.data';
import type { IconName } from '../../data/icon-paths.data';

/**
 * Shared chrome for every converter/utility tool page.
 *
 * Replaces the per-tool hand-rolled headers (each with its own gradient band,
 * emoji glyph and ad-hoc spacing) with one consistent premium layout driven by
 * the existing `TOOLS` registry — so the title, description, accepted formats
 * and output format shown here are the same real metadata the tools directory
 * and search already use. Tool-specific UI is projected as content.
 */
@Component({
  selector: 'app-tool-shell',
  standalone: true,
  imports: [RouterLink, IconComponent, AdBannerComponent, ToolInfoSectionComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="min-h-[60vh] bg-surface-light">
      <div class="container-app" [class]="'max-w-' + width()">

        <!-- Breadcrumb -->
        <nav aria-label="Breadcrumb" class="pt-6 pb-1">
          <ol class="flex items-center gap-1.5 text-xs text-content-muted">
            <li><a routerLink="/" class="hover:text-primary-600 transition-colors">Home</a></li>
            <li aria-hidden="true"><app-icon name="chevron-right" [size]="12" /></li>
            <li><a routerLink="/tools" class="hover:text-primary-600 transition-colors">Tools</a></li>
            <li aria-hidden="true"><app-icon name="chevron-right" [size]="12" /></li>
            <li class="font-medium text-content-secondary" aria-current="page">{{ title() }}</li>
          </ol>
        </nav>

        <!-- Header. The format chips are the one piece of information that
             tells a visitor whether this page does what they came for, so
             they sit on the same line as the title rather than in a third
             row below the description. -->
        <header class="pb-7 pt-4">
          <div class="flex items-start gap-4">
            <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-lg)]
                        border border-primary-100 bg-primary-50 text-primary-600
                        dark:border-primary-900/60 dark:bg-primary-950/50 dark:text-primary-400">
              <app-icon [name]="icon()" [size]="24" />
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h1 class="heading-1">{{ title() }}</h1>
                @if (formats().length || output()) {
                  <span class="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-border
                               bg-elevated px-2 py-1">
                    @for (f of formats(); track f) {
                      <span class="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-content-muted">{{ f }}</span>
                    }
                    @if (output()) {
                      <app-icon name="arrow-right" [size]="11" class="text-content-muted" />
                      <span class="text-[0.625rem] font-bold uppercase tracking-[0.06em] text-primary-600 dark:text-primary-400">{{ output() }}</span>
                    }
                  </span>
                }
              </div>
              <p class="mt-2 max-w-2xl text-[0.9375rem] leading-relaxed text-content-secondary">{{ description() }}</p>
            </div>
          </div>
        </header>

        <!-- Tool body -->
        <ng-content />

        <!-- Privacy reassurance -->
        <p class="mt-6 flex items-center justify-center gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full border border-border bg-elevated
                       px-3 py-1.5 text-xs text-content-muted">
            <app-icon name="shield-check" [size]="13" class="text-success-fg" />
            {{ privacyNote() }}
          </span>
        </p>

        <app-ad-banner slot="horizontal" class="mt-8 block" />
        <div class="h-4"></div>
      </div>
    </div>

    @if (toolId()) {
      <app-tool-info-section [toolId]="toolId()" />
    }

    @if (related().length) {
      <section aria-labelledby="related-tools-heading" class="border-t border-border bg-elevated">
        <div class="container-app max-w-5xl py-10 sm:py-12">
          <h2 id="related-tools-heading" class="heading-2">Related tools</h2>
          <p class="mt-1.5 text-[0.875rem] text-content-secondary">Other tools people use alongside this one, all free with no sign-up.</p>

          <ul class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 list-none p-0">
            @for (tool of related(); track tool.id) {
              <li>
                <a
                  [routerLink]="tool.route"
                  class="group flex h-full items-start gap-3 rounded-xl border border-border-strong bg-elevated dark:bg-slate-800/60 p-4
                         transition-all duration-fast hover:border-primary-300 dark:hover:border-primary-700 hover:shadow-card
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                >
                  <span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-600 dark:bg-primary-950/50 dark:text-primary-400">
                    <app-icon [name]="tool.icon" [size]="18" />
                  </span>
                  <span class="min-w-0">
                    <span class="block text-sm font-semibold text-content-primary group-hover:text-primary-700 dark:group-hover:text-primary-300">{{ tool.title }}</span>
                    <span class="mt-0.5 block text-xs leading-snug text-content-secondary line-clamp-2">{{ tool.description }}</span>
                  </span>
                </a>
              </li>
            }
          </ul>

          <a
            routerLink="/tools"
            class="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 dark:text-primary-400
                   hover:text-primary-700 dark:hover:text-primary-300 rounded
                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            Browse all 38 tools
            <app-icon name="arrow-right" [size]="15" />
          </a>
        </div>
      </section>
    }
  `,
})
export class ToolShellComponent {
  /** Tool id from the `TOOLS` registry — supplies title/description/formats. */
  toolId = input.required<string>();
  /** Max content width token suffix, e.g. '2xl' | '3xl' | '5xl'. */
  width = input<string>('3xl');
  /** Overrides, for pages whose on-page copy should differ from the directory. */
  titleOverride = input<string>('');
  descriptionOverride = input<string>('');
  privacyNote = input<string>('Files are processed securely and auto-deleted within 2 hours.');

  private entry = computed(() => TOOLS.find(t => t.id === this.toolId()));

  title = computed(() => this.titleOverride() || this.entry()?.title || '');
  description = computed(() => this.descriptionOverride() || this.entry()?.description || '');
  formats = computed(() => (this.entry()?.acceptedFormats ?? []).filter(f => !f.includes('/')));
  output = computed(() => this.entry()?.outputFormat ?? '');
  icon = computed<IconName>(() => TOOL_ICONS[this.toolId()] ?? 'file-text');

  /**
   * Up to four sibling tools to offer once someone has finished converting.
   *
   * Same-category tools first (a PDF user most likely wants another PDF
   * tool), then the heaviest-weighted tools from elsewhere as backfill so a
   * sparse category still renders a full row rather than a ragged one or two.
   */
  related = computed(() => {
    const current = this.entry();
    if (!current) return [];

    const byWeight = (a: typeof TOOLS[number], b: typeof TOOLS[number]) =>
      (b.weight ?? 0) - (a.weight ?? 0);
    const candidates = TOOLS.filter(t => t.id !== current.id);

    const picked = [
      ...candidates.filter(t => t.category === current.category).sort(byWeight),
      ...candidates.filter(t => t.category !== current.category).sort(byWeight),
    ].slice(0, 4);

    return picked.map(t => ({
      id: t.id,
      title: t.title,
      description: t.description,
      route: t.route,
      icon: (TOOL_ICONS[t.id] ?? 'file-text') as IconName,
    }));
  });
}
