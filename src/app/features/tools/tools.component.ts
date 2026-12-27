import { Component, OnInit, computed, signal, ChangeDetectionStrategy, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TOOLS, Tool, ToolCategory } from '../../core/models/tool.model';
import { ToolCardComponent } from '../../shared/components/tool-card/tool-card.component';
import { AdBannerComponent } from '../../shared/components/ad-banner/ad-banner.component';
import { IconComponent } from '../../shared/components/icon/icon.component';

interface CategoryDef {
  id: ToolCategory | 'all';
  label: string;
  blurb: string;
}

const CATEGORIES: CategoryDef[] = [
  { id: 'all',      label: 'All tools',        blurb: 'Everything in one place.' },
  { id: 'resume',   label: 'Resume & career',  blurb: 'Build, score and share the documents that get you hired.' },
  { id: 'pdf',      label: 'PDF',              blurb: 'Merge, split, secure and reshape PDF files.' },
  { id: 'document', label: 'Document',         blurb: 'Move content between PDF, Office and plain-text formats.' },
  { id: 'image',    label: 'Image',            blurb: 'Resize, convert and clean up images.' },
  { id: 'archive',  label: 'Archive',          blurb: 'Bundle and compress files for sharing.' },
  { id: 'biodata',  label: 'Biodata',          blurb: 'Marriage and professional biodata, print-ready.' },
];

/** Order used when the grid is grouped under category headings. */
const GROUP_ORDER: ToolCategory[] = ['resume', 'pdf', 'document', 'image', 'archive', 'biodata'];

@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [RouterLink, ToolCardComponent, AdBannerComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- ── Page header ───────────────────────────────────────────────────── -->
    <header class="relative overflow-hidden border-b border-border bg-elevated">
      <div class="pointer-events-none absolute inset-0 bg-pattern-grid bg-[length:64px_64px] opacity-60
                  [mask-image:radial-gradient(ellipse_70%_80%_at_20%_0%,#000_30%,transparent_100%)]
                  [-webkit-mask-image:radial-gradient(ellipse_70%_80%_at_20%_0%,#000_30%,transparent_100%)]"
           aria-hidden="true"></div>
      <div class="container-app relative py-12 sm:py-16">
        <div class="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-2xl">
            <p class="eyebrow mb-3">Tool directory</p>
            <h1 class="display-2">{{ total }} tools, free to use</h1>
            <p class="mt-4 text-[0.9375rem] leading-relaxed text-content-secondary sm:text-base">
              Converters, editors and career tools. Most run without an account, and uploaded
              files are deleted automatically within two hours.
            </p>
          </div>
          <dl class="grid shrink-0 grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-lg)]
                     border border-border bg-border lg:w-80">
            <div class="bg-elevated px-4 py-3">
              <dt class="text-[0.625rem] font-bold uppercase tracking-[0.08em] text-content-muted">Tools</dt>
              <dd class="mt-0.5 text-lg font-bold text-content-primary numeric">{{ total }}</dd>
            </div>
            <div class="bg-elevated px-4 py-3">
              <dt class="text-[0.625rem] font-bold uppercase tracking-[0.08em] text-content-muted">Sign-up</dt>
              <dd class="mt-0.5 text-lg font-bold text-content-primary">None</dd>
            </div>
            <div class="bg-elevated px-4 py-3">
              <dt class="text-[0.625rem] font-bold uppercase tracking-[0.08em] text-content-muted">Purge</dt>
              <dd class="mt-0.5 text-lg font-bold text-content-primary numeric">2 hrs</dd>
            </div>
          </dl>
        </div>
      </div>
    </header>

    <!-- ── Sticky search + filter toolbar ────────────────────────────────── -->
    <!-- Sticks directly BELOW the site header. z-30 keeps it under the
         header (z-50) so it can never cover the main nav, and the
         offset comes from --app-header-h rather than a literal. -->
    <div class="sticky top-[var(--app-header-h)] z-30 border-b border-border
                bg-elevated/95 backdrop-blur-md supports-[backdrop-filter]:bg-elevated/85">
      <div class="container-app py-3.5 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center gap-3">
          <div class="relative flex-1 min-w-0">
            <span class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-content-muted">
              <app-icon name="search" [size]="16" />
            </span>
            <label for="tool-search" class="sr-only">Search tools</label>
            <input
              id="tool-search"
              type="search"
              placeholder="Search by name, format or what you want to do…"
              class="input pl-10"
              [value]="query()"
              (input)="query.set($any($event.target).value)">
            @if (query()) {
              <button type="button" (click)="query.set('')" aria-label="Clear search"
                class="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-content-muted hover:text-content-primary transition-colors">
                <app-icon name="close" [size]="14" />
              </button>
            }
          </div>
          <p class="shrink-0 text-sm text-content-secondary tabular-nums" aria-live="polite">
            {{ matchCount() }} {{ matchCount() === 1 ? 'tool' : 'tools' }}
          </p>
        </div>

        <div class="-mx-1 overflow-x-auto">
          <div role="tablist" aria-label="Filter by category" class="flex gap-2 px-1 pb-0.5 w-max">
            @for (cat of categories; track cat.id) {
              <button type="button" role="tab"
                [attr.aria-selected]="activeCategory() === cat.id"
                (click)="selectCategory(cat.id)"
                [class]="activeCategory() === cat.id
                  ? 'shrink-0 rounded-[var(--radius-md)] border border-primary-600 bg-primary-600 px-3 py-1.5 text-[0.8125rem] font-medium text-white transition-colors'
                  : 'shrink-0 rounded-[var(--radius-md)] border border-border bg-elevated px-3 py-1.5 text-[0.8125rem] font-medium text-content-secondary transition-colors hover:border-border-strong hover:bg-surface-light hover:text-content-primary'">
                {{ cat.label }}
                <span class="ml-1.5 tabular-nums opacity-60">{{ countFor(cat.id) }}</span>
              </button>
            }
          </div>
        </div>
      </div>
    </div>

    <div class="container-app py-8 sm:py-10">
      @if (matchCount() === 0) {
        <!-- ── Empty state ─────────────────────────────────────────────── -->
        <div class="mx-auto max-w-md rounded-[var(--radius-xl)] border border-dashed border-border-strong bg-sunken px-6 py-14 text-center">
          <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] border border-border bg-elevated text-content-muted">
            <app-icon name="search" [size]="22" />
          </div>
          <h2 class="mt-4 text-base font-semibold text-content-primary">No tools match that search</h2>
          <p class="mt-1.5 text-sm text-content-secondary">
            Nothing for <span class="font-medium text-content-primary">“{{ query() }}”</span>{{ activeCategory() !== 'all' ? ' in this category' : '' }}.
            Try a format like “pdf” or “jpg”.
          </p>
          <button type="button" (click)="reset()" class="btn-secondary btn-sm mt-5">
            <app-icon name="refresh" [size]="15" />
            Clear filters
          </button>
        </div>
      } @else if (activeCategory() === 'all' && !query()) {
        <!-- ── Grouped view: the unfiltered directory reads as sections,
                 not one undifferentiated wall of 38 cards. ─────────────── -->
        <div class="space-y-12">
          @for (group of groups(); track group.id) {
            <section>
              <div class="flex items-baseline justify-between gap-4 border-b border-border-strong pb-3 mb-5">
                <div class="min-w-0">
                  <h2 class="text-lg font-bold tracking-tight text-content-primary">{{ group.label }}</h2>
                  <p class="mt-0.5 text-sm text-content-secondary">{{ group.blurb }}</p>
                </div>
                <span class="shrink-0 text-xs font-medium text-content-muted tabular-nums">
                  {{ group.tools.length }}
                </span>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                @for (tool of group.tools; track tool.id) {
                  <app-tool-card [tool]="tool" />
                }
              </div>
            </section>
          }
        </div>
      } @else {
        <!-- ── Flat view while searching or inside one category ─────────── -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          @for (tool of filteredTools(); track tool.id) {
            <app-tool-card [tool]="tool" />
          }
        </div>
      }

      <app-ad-banner slot="horizontal" class="mt-12 block" />
    </div>
  `,
})
export class ToolsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly categories = CATEGORIES;
  readonly total = TOOLS.length;
  readonly query = signal('');
  readonly activeCategory = signal<ToolCategory | 'all'>('all');

  ngOnInit(): void {
    // Deep-link support for homepage cards like "PDF Tools" (?category=pdf)
    // so they land pre-filtered instead of on the unfiltered directory.
    const category = this.route.snapshot.queryParamMap.get('category') as ToolCategory | null;
    if (category && CATEGORIES.some(c => c.id === category)) this.activeCategory.set(category);
  }

  readonly filteredTools = computed(() => {
    const q = this.query().toLowerCase().trim();
    const cat = this.activeCategory();
    return TOOLS.filter(t =>
      (cat === 'all' || t.category === cat) &&
      (!q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.outputFormat.toLowerCase().includes(q) ||
        t.acceptedFormats.some(f => f.toLowerCase().includes(q))),
    );
  });

  readonly matchCount = computed(() => this.filteredTools().length);

  readonly groups = computed(() =>
    GROUP_ORDER
      .map(id => {
        const def = CATEGORIES.find(c => c.id === id)!;
        return { id, label: def.label, blurb: def.blurb, tools: TOOLS.filter(t => t.category === id) };
      })
      .filter(g => g.tools.length > 0),
  );

  countFor(id: ToolCategory | 'all'): number {
    return id === 'all' ? TOOLS.length : TOOLS.filter((t: Tool) => t.category === id).length;
  }

  selectCategory(id: ToolCategory | 'all'): void {
    this.activeCategory.set(id);
    // Keep the URL shareable and consistent with the deep-link support above.
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: id === 'all' ? {} : { category: id },
      replaceUrl: true,
    });
  }

  reset(): void {
    this.query.set('');
    this.selectCategory('all');
  }
}
