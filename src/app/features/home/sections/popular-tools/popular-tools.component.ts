import { Component, ChangeDetectionStrategy, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface PopularTool {
  title: string;
  desc: string;
  route: string;
  iconPath: string;
}

/**
 * Popular tools.
 *
 * Composition notes (2026 redesign)
 * ─────────────────────────────────
 * Each tool used to carry its own two-tone gradient chip — eight gradients
 * drawn from eight unrelated hues (indigo/purple/orange/emerald/pink/rose…),
 * all of them meaningless. They were also solid blobs with no glyph, so the
 * colour was doing the work an icon should do. Chips now carry the real tool
 * glyph on the single brand tint.
 *
 * Layout is one bordered surface split by hairlines rather than eight
 * floating cards, which reads as a directory — what this section is — and
 * distinguishes it from the product bento above.
 */
const POPULAR_TOOLS: PopularTool[] = [
  { title: 'Resume Builder',    desc: 'ATS-friendly resume, free',       route: '/resume-builder', iconPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { title: 'PDF to Word',       desc: 'PDF to editable .docx',           route: '/pdf-to-word',    iconPath: 'M4 6a2 2 0 012-2h7l5 5v9a2 2 0 01-2 2H6a2 2 0 01-2-2V6z M13 4v5h5' },
  { title: 'Word to PDF',       desc: '.docx to polished PDF',           route: '/word-to-pdf',    iconPath: 'M4 4h16v16H4z M8 9h8M8 13h8M8 17h5' },
  { title: 'Merge & Split PDF', desc: 'Combine, split, reorder pages',   route: '/pdf-editor',     iconPath: 'M8 4H5a1 1 0 00-1 1v14a1 1 0 001 1h3M16 4h3a1 1 0 011 1v14a1 1 0 01-1 1h-3M12 8v8' },
  { title: 'Compress Files',    desc: 'Shrink images & PDFs to ZIP',     route: '/compress',       iconPath: 'M4 8V5a1 1 0 011-1h14a1 1 0 011 1v3M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3M9 12h6' },
  { title: 'Portfolio Builder', desc: 'Live, shareable portfolio page',  route: '/portfolio',      iconPath: 'M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9zM3 12h18M12 3c2.2 2.6 2.2 15.4 0 18M12 3c-2.2 2.6-2.2 15.4 0 18' },
  { title: 'Image Converter',   desc: 'Resize, crop, convert images',    route: '/image-editor',   iconPath: 'M3 5a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5z M8.5 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z M21 15l-5-5-9 9' },
  { title: 'Biodata Maker',     desc: 'Marriage & professional biodata', route: '/biodata-maker',  iconPath: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 1116 0' },
];

@Component({
  selector: 'app-popular-tools',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="lp-section lp-band">
      <div class="container-app">
        <div class="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div class="max-w-lg">
            <p class="eyebrow mb-3">Popular tools</p>
            <h2 class="display-2">Jump straight to what you need.</h2>
          </div>

          <div class="relative w-full shrink-0 sm:w-72">
            <svg class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-content-muted"
                 viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
            </svg>
            <input
              type="text"
              placeholder="Search tools…"
              aria-label="Search popular tools"
              class="input w-full pl-9"
              [value]="query()"
              (input)="query.set($any($event.target).value)"
            >
          </div>
        </div>

        @if (filtered().length > 0) {
          <!-- One surface, hairline-split. gap-px over a border-coloured
               background is what draws the rules without 8 nested borders. -->
          <ul class="grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-lg)]
                     border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            @for (t of filtered(); track t.title) {
              <li class="bg-elevated">
                <a [routerLink]="t.route"
                   class="group flex h-full items-center gap-3 p-4 transition-colors duration-fast
                          hover:bg-surface-light focus-visible:outline-none focus-visible:bg-surface-light">
                  <span class="lp-icon-tile" aria-hidden="true">
                    <svg class="h-[1.125rem] w-[1.125rem]" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" stroke-width="1.75">
                      <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="t.iconPath"/>
                    </svg>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-[0.8125rem] font-semibold text-content-primary">{{ t.title }}</span>
                    <span class="block truncate text-xs text-content-muted">{{ t.desc }}</span>
                  </span>
                  <svg class="h-4 w-4 shrink-0 text-content-muted opacity-0 transition-opacity duration-fast
                              group-hover:opacity-100"
                       viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6"/>
                  </svg>
                </a>
              </li>
            }
          </ul>
        } @else {
          <div class="rounded-[var(--radius-lg)] border border-dashed border-border-strong bg-sunken py-14 text-center">
            <p class="font-medium text-content-secondary">No tools match "{{ query() }}"</p>
            <button type="button" class="btn-ghost btn-sm mt-2" (click)="query.set('')">Clear search</button>
          </div>
        }

        <div class="mt-8">
          <a routerLink="/tools" class="btn-secondary btn-sm">
            View all 38 tools
            <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 12h14M13 6l6 6-6 6"/>
            </svg>
          </a>
        </div>
      </div>
    </section>
  `,
})
export class PopularToolsComponent {
  readonly query = signal('');
  private readonly tools = POPULAR_TOOLS;

  readonly filtered = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) return this.tools;
    return this.tools.filter(t => t.title.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q));
  });
}
