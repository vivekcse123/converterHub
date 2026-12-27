import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { PortfolioData, PortfolioSectionType } from '../../models/portfolio.model';
import { visibleSections } from './theme-helpers';

export interface NavTarget { id: string; label: string; }

/** Sections worth a nav link — hero is the page top, contact gets the CTA. */
const NAV_LABELS: Partial<Record<PortfolioSectionType, string>> = {
  about: 'About',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Work',
  education: 'Education',
  testimonials: 'Testimonials',
};

/**
 * Responsive site navigation shared by every portfolio theme.
 *
 * The themes previously had no navigation at all, which is the main reason
 * they read as documents rather than personal websites: on a long page there
 * was no way to reach the work section without scrolling past everything.
 *
 * Links are generated from whichever sections the user actually enabled, so a
 * portfolio with no testimonials never shows a dead link. `tone` lets a dark
 * theme reuse this without inheriting light-theme colours.
 */
@Component({
  selector: 'app-site-nav',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <header class="sticky top-0 z-30 backdrop-blur border-b"
            [class]="tone() === 'dark'
              ? 'bg-black/60 border-white/10'
              : 'bg-white/80 border-black/5'">
      <nav class="mx-auto flex items-center justify-between gap-6 px-6 sm:px-10 h-16"
           [class]="widthClass()"
           aria-label="Site">

        <!-- Wordmark -->
        <a [href]="'#top'" class="font-bold tracking-tight truncate"
           [class]="tone() === 'dark' ? 'text-white' : 'text-slate-900'">
          {{ name() }}
        </a>

        <!-- Desktop links -->
        <div class="hidden md:flex items-center gap-7">
          @for (t of targets(); track t.id) {
            <a [href]="'#' + t.id"
               class="text-sm font-medium transition-colors"
               [class]="tone() === 'dark'
                 ? 'text-white/65 hover:text-white'
                 : 'text-slate-500 hover:text-slate-900'">
              {{ t.label }}
            </a>
          }
          @if (contactId()) {
            <a [href]="'#' + contactId()"
               class="text-sm font-semibold px-4 py-2 rounded-full text-white transition-opacity hover:opacity-90"
               [style.background]="accent()">
              Get in touch
            </a>
          }
        </div>

        <!-- Mobile toggle -->
        <button type="button" class="md:hidden p-2 -mr-2 rounded-lg"
                [class]="tone() === 'dark' ? 'text-white' : 'text-slate-900'"
                [attr.aria-expanded]="open()"
                aria-label="Toggle navigation"
                (click)="open.set(!open())">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            @if (open()) {
              <path stroke-linecap="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
            } @else {
              <path stroke-linecap="round" stroke-width="2" d="M4 7h16M4 12h16M4 17h16"/>
            }
          </svg>
        </button>
      </nav>

      <!-- Mobile sheet -->
      @if (open()) {
        <div class="md:hidden border-t px-6 py-3 flex flex-col"
             [class]="tone() === 'dark' ? 'border-white/10 bg-black/80' : 'border-black/5 bg-white/95'">
          @for (t of targets(); track t.id) {
            <a [href]="'#' + t.id" (click)="open.set(false)"
               class="py-2.5 text-sm font-medium"
               [class]="tone() === 'dark' ? 'text-white/80' : 'text-slate-600'">
              {{ t.label }}
            </a>
          }
          @if (contactId()) {
            <a [href]="'#' + contactId()" (click)="open.set(false)"
               class="mt-2 mb-1 py-2.5 text-sm font-semibold rounded-full text-white text-center"
               [style.background]="accent()">
              Get in touch
            </a>
          }
        </div>
      }
    </header>
  `,
})
export class SiteNavComponent {
  readonly portfolio = input.required<PortfolioData>();
  readonly tone = input<'light' | 'dark'>('light');
  readonly widthClass = input('max-w-5xl');

  readonly open = signal(false);

  readonly accent = computed(() => this.portfolio().theme.accentColor || '#4f46e5');

  readonly name = computed(() => {
    const p = this.portfolio();
    return p.displayName || p.username || 'Portfolio';
  });

  readonly targets = computed<NavTarget[]>(() =>
    visibleSections(this.portfolio())
      .filter(s => NAV_LABELS[s.type])
      .map(s => ({ id: s.id, label: NAV_LABELS[s.type]! })));

  readonly contactId = computed(() =>
    visibleSections(this.portfolio()).find(s => s.type === 'contact')?.id ?? null);
}
