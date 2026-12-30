import {
  Component, ChangeDetectionStrategy, OnInit, computed, inject, signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { getDisplayName, getTagline, getProfilePhoto, resolveMediaUrl } from '../../models/portfolio.model';
import { TemplateThumbComponent } from '../../components/template-gallery/template-thumb.component';

const SITE_ORIGIN = 'https://www.apnaconverter.com';

/**
 * Portfolio overview — the page a returning customer lands on.
 *
 * Shows the state of the live site (published or not, where it lives, when it
 * last changed, how many people have seen it) and the handful of actions that
 * operate on the site as a whole. Editing lives one click away in the
 * workspace; this page is deliberately not a second editor.
 *
 * Visitor count is the real `views` counter the public endpoint increments. No
 * other analytics are shown, because no other analytics exist — inventing a
 * chart here would be fabricated data.
 */
@Component({
  selector: 'app-portfolio-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, TemplateThumbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
      <div class="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

        @if (store.loading()) {
          <div class="grid place-items-center py-24">
            <span class="w-9 h-9 border-[3px] border-primary-500 border-t-transparent rounded-full animate-spin"></span>
          </div>
        } @else if (store.isNew()) {

          <!-- ── Empty state ── -->
          <div class="max-w-xl">
            <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Build your portfolio website
            </h1>
            <p class="mt-3 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Pick a template, add your work, and publish a personal site at your own
              address, with no code and no hosting to set up.
            </p>
            <div class="mt-6 flex flex-wrap gap-3">
              <a routerLink="/portfolio/edit"
                 class="inline-flex items-center gap-2 text-[14px] font-bold px-5 py-3 min-h-[46px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors">
                Create my portfolio
              </a>
              <a routerLink="/portfolio/templates"
                 class="inline-flex items-center text-[14px] font-semibold px-5 py-3 min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 transition-colors">
                Browse templates
              </a>
            </div>
            <p class="mt-4 text-[12.5px] text-slate-500 dark:text-slate-400">
              Two templates are free to use and publish. Three more come with Pro.
            </p>
          </div>

        } @else {
          @if (store.portfolio(); as p) {

          <!-- ── Header ── -->
          <div class="flex flex-wrap items-start justify-between gap-4 mb-7">
            <div class="min-w-0">
              <div class="flex items-center gap-2.5 mb-2">
                <span class="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md"
                      [class]="statusClass()">
                  <span class="w-1.5 h-1.5 rounded-full" [class]="statusDotClass()"></span>
                  {{ statusLabel() }}
                </span>
                @if (store.hasUnpublishedChanges()) {
                  <span class="text-[11px] font-bold uppercase tracking-wider px-2 py-1 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    Unpublished changes
                  </span>
                }
              </div>
              <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight truncate">
                {{ displayName() }}
              </h1>
              @if (tagline()) {
                <p class="mt-1 text-[14px] text-slate-600 dark:text-slate-300 line-clamp-2 max-w-2xl">{{ tagline() }}</p>
              }
            </div>

            <div class="flex flex-wrap gap-2 shrink-0">
              <a routerLink="/portfolio/edit"
                 class="inline-flex items-center gap-2 text-[13px] font-bold px-4 py-2.5 min-h-[42px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" class="w-4 h-4" aria-hidden="true"><path d="M4 20h4L19 9a2.8 2.8 0 10-4-4L4 16z"/></svg>
                Edit website
              </a>
              @if (isLive()) {
                <a [href]="publicUrl()" target="_blank" rel="noopener"
                   class="inline-flex items-center gap-2 text-[13px] font-semibold px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900 transition-colors">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" class="w-4 h-4" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5"/></svg>
                  View live site
                </a>
              }
            </div>
          </div>

          <div class="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">

            <!-- ── Live preview card ── -->
            <section class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <div class="min-w-0">
                  <h2 class="text-[13px] font-bold text-slate-800 dark:text-slate-100">Your website</h2>
                  <p class="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">{{ store.template().name }}</p>
                </div>
                <a routerLink="/portfolio/templates"
                   class="shrink-0 text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[32px] inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                  Change template
                </a>
              </div>
              <div class="aspect-[16/10] bg-slate-100 dark:bg-slate-800">
                <app-template-thumb [templateId]="p.theme.templateId" />
              </div>
              <p class="px-4 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800">
                Shown with sample content. Open the editor to see your own.
              </p>
            </section>

            <div class="grid gap-5 content-start">

              <!-- ── URL + publishing ── -->
              <section class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <h2 class="text-[13px] font-bold text-slate-800 dark:text-slate-100 mb-3">Web address</h2>

                @if (p.username) {
                  <div class="flex items-center gap-1.5 mb-3">
                    <code class="flex-1 min-w-0 truncate text-[12px] px-2.5 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                      {{ publicUrl() }}
                    </code>
                    <button type="button" (click)="copyUrl()"
                            class="shrink-0 text-[11.5px] font-semibold px-2.5 py-2 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      {{ copied() ? 'Copied' : 'Copy' }}
                    </button>
                  </div>
                } @else {
                  <p class="text-[12.5px] text-amber-700 dark:text-amber-400 mb-3">
                    You haven't claimed a URL yet. Set one in the editor's Settings tab.
                  </p>
                }

                <div class="flex flex-wrap gap-2">
                  @if (isLive()) {
                    @if (store.hasUnpublishedChanges()) {
                      <button type="button" (click)="publish()" [disabled]="busy()"
                              class="inline-flex items-center gap-1.5 text-[12.5px] font-bold px-3.5 py-2 min-h-[38px] rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 text-white transition-colors">
                        Publish changes
                      </button>
                    }
                    <button type="button" (click)="confirmUnpublish.set(true)" [disabled]="busy()"
                            class="inline-flex items-center text-[12.5px] font-semibold px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                      Unpublish
                    </button>
                  } @else {
                    <button type="button" (click)="publish()" [disabled]="busy() || !p.username"
                            class="inline-flex items-center gap-1.5 text-[12.5px] font-bold px-3.5 py-2 min-h-[38px] rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white transition-colors">
                      @if (busy()) {
                        <span class="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true"></span>
                      }
                      {{ p.status === 'published' ? 'Make live again' : 'Publish website' }}
                    </button>
                  }
                </div>

                @if (confirmUnpublish()) {
                  <div class="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900" role="alertdialog">
                    <p class="text-[12.5px] text-amber-900 dark:text-amber-200">
                      Your site will stop being reachable at that address. Your content and
                      the published version are kept, so you can make it live again any time.
                    </p>
                    <div class="mt-2.5 flex gap-2">
                      <button type="button" (click)="unpublish()"
                              class="text-[12px] font-bold px-3 py-1.5 min-h-[34px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors">
                        Unpublish
                      </button>
                      <button type="button" (click)="confirmUnpublish.set(false)"
                              class="text-[12px] font-semibold px-3 py-1.5 min-h-[34px] rounded-lg text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors">
                        Keep it live
                      </button>
                    </div>
                  </div>
                }
              </section>

              <!-- ── Stats ── -->
              <section class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                <h2 class="text-[13px] font-bold text-slate-800 dark:text-slate-100 mb-3">At a glance</h2>
                <dl class="grid grid-cols-2 gap-3">
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                    <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Visitors</dt>
                    <dd class="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums">{{ p.views ?? 0 }}</dd>
                  </div>
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                    <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Live sections</dt>
                    <dd class="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums">{{ liveSections() }}</dd>
                  </div>
                  <div class="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60">
                    <dt class="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Last updated</dt>
                    <dd class="mt-1 text-[13.5px] font-semibold text-slate-800 dark:text-slate-100">
                      {{ p.updatedAt ? (p.updatedAt | date: 'd MMM y, h:mm a') : 'Not saved yet' }}
                    </dd>
                    @if (p.publishedAt) {
                      <dd class="mt-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                        Published {{ p.publishedAt | date: 'd MMM y' }}
                      </dd>
                    }
                  </div>
                </dl>
              </section>

              <!-- ── Setup checklist ── -->
              @if (completeness().done < completeness().total) {
                <section class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <div class="flex items-baseline justify-between gap-2 mb-3">
                    <h2 class="text-[13px] font-bold text-slate-800 dark:text-slate-100">Finish your site</h2>
                    <span class="text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {{ completeness().done }}/{{ completeness().total }}
                    </span>
                  </div>
                  <div class="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3.5">
                    <span class="block h-full bg-primary-600 rounded-full transition-[width] duration-500 motion-reduce:transition-none"
                          [style.width.%]="(completeness().done / completeness().total) * 100"></span>
                  </div>
                  <ul class="grid gap-1.5">
                    @for (s of completeness().steps; track s.label) {
                      @if (!s.done) {
                        <li class="flex items-center gap-2 text-[12.5px] text-slate-600 dark:text-slate-300">
                          <span class="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600 shrink-0" aria-hidden="true"></span>
                          {{ s.label }}
                        </li>
                      }
                    }
                  </ul>
                </section>
              }
            </div>
          </div>
          }
        }
      </div>
    </div>
  `,
})
export class PortfolioDashboardComponent implements OnInit {
  readonly store = inject(PortfolioStoreService);
  private notify = inject(NotificationService);
  private router = inject(Router);

  readonly busy = signal(false);
  readonly copied = signal(false);
  readonly confirmUnpublish = signal(false);

  readonly resolveMediaUrl = resolveMediaUrl;
  readonly completeness = this.store.completeness;

  readonly displayName = computed(() => {
    const p = this.store.portfolio();
    return p ? getDisplayName(p) : '';
  });
  readonly tagline = computed(() => {
    const p = this.store.portfolio();
    return p ? getTagline(p) : '';
  });
  readonly photo = computed(() => {
    const p = this.store.portfolio();
    return p ? getProfilePhoto(p) : '';
  });

  readonly isLive = this.store.isPublished;

  readonly publicUrl = computed(() => {
    const u = this.store.portfolio()?.username;
    return u ? `${SITE_ORIGIN}/p/${u}` : '';
  });

  readonly liveSections = computed(() => {
    const p = this.store.portfolio();
    return p ? p.sections.filter(s => s.enabled).length : 0;
  });

  statusLabel(): string {
    const p = this.store.portfolio();
    if (!p) return '';
    if (p.status === 'published' && p.isPublic) return 'Live';
    if (p.status === 'published') return 'Unpublished';
    return 'Draft';
  }

  statusClass(): string {
    const label = this.statusLabel();
    if (label === 'Live') return 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300';
    if (label === 'Unpublished') return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200';
    return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200';
  }

  statusDotClass(): string {
    return this.statusLabel() === 'Live' ? 'bg-emerald-500' : 'bg-slate-400';
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  async publish(): Promise<void> {
    this.busy.set(true);
    try {
      const result = await this.store.publish();
      if (result.ok) this.notify.success('Your portfolio is live', this.publicUrl());
      else this.notify.error('Could not publish', result.message || 'Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async unpublish(): Promise<void> {
    this.confirmUnpublish.set(false);
    this.busy.set(true);
    try {
      const ok = await this.store.unpublish();
      if (ok) this.notify.success('Portfolio unpublished', 'Your site is no longer publicly reachable.');
      else this.notify.error('Could not unpublish', 'Please try again.');
    } finally {
      this.busy.set(false);
    }
  }

  async copyUrl(): Promise<void> {
    const url = this.publicUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      // Clipboard access can be blocked; the URL is visible and selectable.
    }
  }

  /** Kept for the empty-state CTA, which routes rather than mutating state. */
  goToEditor(): void {
    void this.router.navigate(['/portfolio/edit']);
  }
}
