import {
  Component, ChangeDetectionStrategy, OnInit, computed, inject, signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AuthService } from '../../../../core/services/auth.service';
import { SeoService } from '../../../../core/services/seo.service';
import {
  PORTFOLIO_TEMPLATES, PortfolioTemplateMeta, TEMPLATE_CATEGORIES, canUseTemplate,
} from '../../data/portfolio-templates.data';
import { TemplateThumbComponent } from '../../components/template-gallery/template-thumb.component';
import { TemplatePreviewModalComponent } from '../../components/template-gallery/template-preview-modal.component';

type Filter = 'all' | 'free' | 'premium' | string;

/**
 * The portfolio template gallery.
 *
 * Every card is a live render of the real template with realistic sample
 * content — scaled down, but the actual component, so what is shown is what
 * gets built. The brief explicitly rules out skeleton previews and gradient
 * rectangles, and a screenshot would go stale the moment a template changes.
 *
 * Filters only list categories that at least one template belongs to, so no
 * filter can produce an empty result.
 */
@Component({
  selector: 'app-template-gallery',
  standalone: true,
  imports: [RouterLink, TemplateThumbComponent, TemplatePreviewModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        <!-- Header -->
        <div class="max-w-2xl mb-7">
          <a [routerLink]="backLink()"
             class="inline-flex items-center gap-1.5 min-h-[24px] text-[12.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors mb-3">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true"><path d="M15 19l-7-7 7-7"/></svg>
            {{ backLabel() }}
          </a>
          <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Portfolio templates
          </h1>
          <p class="mt-3 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
            Five genuinely different personal websites. Every preview below is the real
            template, rendered live. Switch any time without losing your content.
          </p>
        </div>

        <!-- Filters -->
        <div class="flex flex-wrap gap-1.5 mb-6" role="group" aria-label="Filter templates">
          @for (f of filters; track f.value) {
            <button type="button" (click)="filter.set(f.value)"
                    class="text-[12.5px] font-semibold px-3.5 py-2 min-h-[36px] rounded-lg border transition-colors"
                    [class]="filter() === f.value
                      ? 'border-primary-600 bg-primary-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 bg-white dark:bg-slate-900'"
                    [attr.aria-pressed]="filter() === f.value">
              {{ f.label }}
              <span class="ml-1 opacity-60 tabular-nums">{{ countFor(f.value) }}</span>
            </button>
          }
        </div>

        <!-- Cards -->
        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (t of visible(); track t.id) {
            <article class="group flex flex-col rounded-2xl border overflow-hidden bg-white dark:bg-slate-900 transition-colors"
                     [class]="isCurrent(t.id)
                       ? 'border-primary-500'
                       : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'">

              <div class="relative aspect-[4/3] border-b border-slate-200 dark:border-slate-800">
                <app-template-thumb [templateId]="t.id" />

                @if (isCurrent(t.id)) {
                  <span class="absolute top-2.5 left-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-primary-600 text-white">
                    In use
                  </span>
                }
                <span class="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md"
                      [class]="t.tier === 'premium'
                        ? 'bg-amber-500 text-white'
                        : 'bg-emerald-600 text-white'">
                  {{ t.tier === 'premium' ? 'Premium' : 'Free' }}
                </span>

                @if (locked(t.id)) {
                  <span class="absolute inset-0 grid place-items-center bg-slate-900/45" aria-hidden="true">
                    <span class="w-9 h-9 rounded-full bg-white/95 grid place-items-center">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4 text-slate-700"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 118 0v4"/></svg>
                    </span>
                  </span>
                }
              </div>

              <div class="p-4 flex flex-col flex-1">
                <h2 class="text-[15px] font-bold text-slate-900 dark:text-white">{{ t.name }}</h2>
                <p class="mt-1.5 text-[12.5px] text-slate-600 dark:text-slate-300 leading-relaxed">{{ t.description }}</p>

                <p class="mt-2.5 text-[11.5px] font-semibold text-slate-500 dark:text-slate-400">
                  Ideal for {{ lowerFirst(t.suitedTo) }}
                </p>

                <ul class="mt-3 flex flex-wrap gap-1.5">
                  @for (h of t.highlights; track h) {
                    <li class="text-[10.5px] font-medium px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ h }}</li>
                  }
                </ul>

                <div class="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex gap-2">
                  <button type="button" (click)="preview.set(t)"
                          class="flex-1 text-[12.5px] font-semibold px-3 py-2.5 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    Preview
                  </button>
                  @if (locked(t.id)) {
                    <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
                       class="flex-1 inline-flex items-center justify-center text-[12.5px] font-bold px-3 py-2.5 min-h-[40px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition-colors">
                      Get Pro
                    </a>
                  } @else if (isCurrent(t.id)) {
                    <span class="flex-1 inline-flex items-center justify-center text-[12.5px] font-bold px-3 py-2.5 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      Current
                    </span>
                  } @else {
                    <button type="button" (click)="use(t)"
                            class="flex-1 text-[12.5px] font-bold px-3 py-2.5 min-h-[40px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors">
                      Use template
                    </button>
                  }
                </div>
              </div>
            </article>
          }
        </div>

        @if (hasLocked() && !store.canUsePremiumTemplates()) {
          <div class="mt-8 p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <h2 class="text-[15px] font-bold text-slate-900 dark:text-white">About free and premium</h2>
            <p class="mt-2 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              Professional Minimal and Creative Portfolio are free. You can build, customise
              and publish a complete website on either, with your own URL. Executive Pro,
              Developer Studio and Freelancer Studio need either the Portfolio plan
              (&#8377;149 once, 12 months, these templates only) or any Complete plan
              (&#8377;299/year, which adds the resume builder, cover letters and the
              job tracker for &#8377;150 more). Switching templates never affects your content.
            </p>
            <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
               class="mt-4 inline-flex items-center text-[13px] font-bold px-4 py-2.5 min-h-[42px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors">
              Compare both plans
            </a>
          </div>
        }
      </div>
    </div>

    @if (preview(); as t) {
      <app-template-preview-modal
        [template]="t"
        [locked]="locked(t.id)"
        (close)="preview.set(null)"
        (use)="use(t)" />
    }
  `,
})
export class TemplateGalleryComponent implements OnInit {
  readonly store = inject(PortfolioStoreService);
  private auth = inject(AuthService);
  private notify = inject(NotificationService);
  private router = inject(Router);
  private seo = inject(SeoService);

  readonly templates = PORTFOLIO_TEMPLATES;
  readonly filter = signal<Filter>('all');
  readonly preview = signal<PortfolioTemplateMeta | null>(null);

  readonly filters: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All templates' },
    { value: 'free', label: 'Free' },
    { value: 'premium', label: 'Premium' },
    ...TEMPLATE_CATEGORIES.map(c => ({ value: c as Filter, label: c })),
  ];

  readonly visible = computed(() => this.matching(this.filter()));

  readonly hasLocked = computed(() =>
    PORTFOLIO_TEMPLATES.some(t => !canUseTemplate(t.id, this.store.canUsePremiumTemplates())));

  private matching(filter: Filter): PortfolioTemplateMeta[] {
    if (filter === 'all') return PORTFOLIO_TEMPLATES;
    if (filter === 'free' || filter === 'premium') {
      return PORTFOLIO_TEMPLATES.filter(t => t.tier === filter);
    }
    return PORTFOLIO_TEMPLATES.filter(t => (t.categories as string[]).includes(filter));
  }

  countFor(filter: Filter): number { return this.matching(filter).length; }

  isCurrent(id: string): boolean {
    return this.store.portfolio()?.theme.templateId === id;
  }

  locked(id: string): boolean {
    return !canUseTemplate(id, this.store.canUsePremiumTemplates());
  }

  lowerFirst(value: string): string {
    return value.charAt(0).toLowerCase() + value.slice(1);
  }

  async ngOnInit(): Promise<void> {
    this.seo.setPage({
      title: 'Portfolio Templates | ApnaConverter',
      description:
        'Five professionally designed portfolio website templates: two free, three premium. ' +
        'Preview each one live, then build and publish your personal site without writing code.',
      canonical: 'https://www.apnaconverter.com/portfolio/templates',
    });
    await this.store.load();
  }

  backLink(): string {
    return this.auth.isLoggedIn() ? '/portfolio/dashboard' : '/portfolio';
  }

  backLabel(): string {
    return this.auth.isLoggedIn() ? 'Back to my portfolio' : 'Back to portfolio overview';
  }

  async use(template: PortfolioTemplateMeta): Promise<void> {
    if (this.locked(template.id)) {
      void this.router.navigate(['/pricing'], { queryParams: { upgrade: 'portfolio-templates' } });
      return;
    }

    // Logged out: the gallery is public, so this is the first point an account
    // is genuinely required. Carry the chosen template through registration so
    // the builder opens on it instead of asking a second time.
    if (!this.auth.isLoggedIn()) {
      this.preview.set(null);
      void this.router.navigate(['/register'], {
        queryParams: { returnUrl: `/portfolio/edit?template=${template.id}` },
      });
      return;
    }

    // No portfolio yet: hand the choice to onboarding rather than creating a
    // half-formed document here with no URL claimed.
    if (this.store.isNew()) {
      this.preview.set(null);
      void this.router.navigate(['/portfolio/edit']);
      return;
    }

    const result = this.store.selectTemplate(template.id);
    if (!result.ok) {
      this.notify.error('Could not switch template', result.message || 'Please try again.');
      return;
    }
    this.preview.set(null);
    await this.store.saveNow();
    this.notify.success(`${template.name} applied`, 'Your content is unchanged. Open the editor to fine-tune the design.');
    void this.router.navigate(['/portfolio/edit']);
  }
}
