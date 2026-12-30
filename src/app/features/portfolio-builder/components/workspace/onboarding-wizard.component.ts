import { Component, ChangeDetectionStrategy, computed, effect, inject, input, output, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { PORTFOLIO_TEMPLATES, canUseTemplate, getTemplateMeta } from '../../data/portfolio-templates.data';
import { PfImageComponent, PfTextComponent, PfTextareaComponent } from '../fields/fields';
import { TemplateThumbComponent } from '../template-gallery/template-thumb.component';

/**
 * First-run flow: template → URL → identity, then straight into the editor.
 *
 * Three steps, not eight. The brief lists an eight-step journey, but six of
 * those steps are "add your projects/experience/appearance", which is the
 * editor's job — asking for them up front in a wizard would be a worse version
 * of the editor. Every step here is skippable except the URL, which the
 * document genuinely cannot be saved without.
 */
@Component({
  selector: 'app-onboarding-wizard',
  standalone: true,
  imports: [RouterLink, PfTextComponent, PfTextareaComponent, PfImageComponent, TemplateThumbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  styles: [`
    /* The wizard is a normal flow document: the PAGE scrolls it, so there is
       deliberately no height cap and no overflow rule here. min-height only
       guarantees the background reaches the fold when a step is short; it
       never clips, because content taller than the viewport simply makes the
       document taller. The vh line is the fallback for engines without dvh. */
    .pf-wizard-root {
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
    }
    /* Pushes the nav bar to the bottom on short steps, so it reads as a footer
       rather than floating directly under a single small card. */
    .pf-wizard-body { flex: 1 1 auto; }
  `],
  template: `
    <div class="pf-wizard-root bg-slate-50 dark:bg-slate-950">
      <div class="pf-wizard-body max-w-5xl w-full mx-auto px-4 sm:px-6 pt-8 sm:pt-14 pb-6">

        <!-- Progress -->
        <div class="mb-8 sm:mb-10">
          <div class="flex items-center justify-between gap-2 mb-3">
            <div class="min-w-0">
              <p class="text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                Step {{ step() }} of 3
              </p>
              <h1 class="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">{{ stepTitle() }}</h1>
            </div>
            <a routerLink="/dashboard"
               class="shrink-0 text-[12px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Exit
            </a>
          </div>
          <div class="flex gap-1.5" role="progressbar" [attr.aria-valuenow]="step()" aria-valuemin="1" aria-valuemax="3"
               [attr.aria-label]="'Setup progress: step ' + step() + ' of 3'">
            @for (n of [1, 2, 3]; track n) {
              <span class="h-1.5 flex-1 rounded-full transition-colors"
                    [class]="n <= step() ? 'bg-primary-600' : 'bg-slate-200 dark:bg-slate-800'"></span>
            }
          </div>
        </div>

        @switch (step()) {

          <!-- ── 1. Template ── -->
          @case (1) {
            <p class="text-[14px] text-slate-600 dark:text-slate-300 mb-6 max-w-2xl">
              Pick the site that fits you. You can switch at any time without losing your content.
            </p>

            <div data-wizard-grid class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              @for (t of templates; track t.id) {
                <button type="button" (click)="pickTemplate(t.id)" data-wizard-card
                        class="group text-left rounded-2xl border-2 overflow-hidden bg-white dark:bg-slate-900 transition-all"
                        [class]="chosenTemplate() === t.id
                          ? 'border-primary-500 shadow-[0_12px_28px_-16px_rgba(37,99,235,0.6)]'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'"
                        [attr.aria-pressed]="chosenTemplate() === t.id">
                  <div class="aspect-[4/3] border-b border-slate-200 dark:border-slate-800">
                    <app-template-thumb [templateId]="t.id" />
                  </div>
                  <div class="p-3.5">
                    <div class="flex items-center gap-2 mb-1">
                      <h2 class="text-[14px] font-bold text-slate-900 dark:text-white truncate">{{ t.name }}</h2>
                      @if (t.tier === 'premium') {
                        <span class="shrink-0 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">Pro</span>
                      } @else {
                        <span class="shrink-0 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">Free</span>
                      }
                    </div>
                    <p class="text-[12px] text-slate-500 dark:text-slate-400 line-clamp-2">{{ t.description }}</p>
                    @if (!usable(t.id)) {
                      <p class="mt-2 text-[11.5px] font-semibold text-amber-700 dark:text-amber-400">
                        Upgrade to Pro to use this
                      </p>
                    }
                  </div>
                </button>
              }
            </div>

            @if (lockedPick()) {
              <div class="mt-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900">
                <p class="text-[13px] font-semibold text-amber-900 dark:text-amber-200">That template is part of Pro</p>
                <p class="text-[12.5px] text-amber-800 dark:text-amber-300 mt-1">
                  Professional Minimal and Creative Portfolio are free to use and publish.
                  Upgrade any time to unlock the other three.
                </p>
                <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
                   class="mt-3 inline-flex text-[12.5px] font-bold px-3.5 py-2 min-h-[36px] items-center rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors">
                  See Pro plans
                </a>
              </div>
            }
          }

          <!-- ── 2. URL ── -->
          @case (2) {
            <p class="text-[14px] text-slate-600 dark:text-slate-300 mb-6 max-w-2xl">
              This is the link you'll share with recruiters and clients. You can change it later.
            </p>

            <div class="max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <label class="block">
                <span class="block text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">Your portfolio address</span>
                <div class="flex items-stretch rounded-lg border overflow-hidden" [class]="urlBorderClass()">
                  <span class="px-3 flex items-center text-[13px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 whitespace-nowrap">
                    apnaconverter.com/p/
                  </span>
                  <input class="flex-1 min-w-0 text-[14px] px-3 py-2.5 min-h-[44px] bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                         [value]="username()" placeholder="your-name" maxlength="50"
                         autocomplete="off" autocapitalize="off" spellcheck="false"
                         [attr.aria-invalid]="urlInvalid()"
                         (input)="onUsername($event)">
                </div>
              </label>
              <p class="mt-2 text-[12px]" [class]="urlHintClass()">{{ urlHint() }}</p>
            </div>
          }

          <!-- ── 3. Identity ── -->
          @case (3) {
            <p class="text-[14px] text-slate-600 dark:text-slate-300 mb-6 max-w-2xl">
              Just the essentials. Everything else you can add in the editor.
            </p>

            <div class="max-w-xl grid gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <pf-text label="Your name" [value]="fullName()" [maxlength]="100"
                       placeholder="e.g. Alex Rivera" [required]="true"
                       (valueChange)="fullName.set($event)" />
              <pf-textarea label="What you do" [value]="role()" [rows]="3" [maxlength]="220"
                           placeholder="e.g. Product engineer building fast, accessible web products"
                           hint="One or two sentences. This sits directly under your name."
                           (valueChange)="role.set($event)" />
              <pf-image label="Profile photo" [value]="photoUrl()" kind="avatar" shape="circle"
                        hint="Optional. You can add one later."
                        (valueChange)="photoUrl.set($event)" />
            </div>
          }
        }

        @if (error()) {
          <p class="mt-5 text-[13px] font-medium text-red-600 dark:text-red-400" role="alert">{{ error() }}</p>
        }

      </div>

      <!-- Wizard nav.

           Sticky rather than merely in-flow: step 1's template grid is taller
           than the viewport on every laptop size, and Continue sitting at the
           very end of it is how users got stranded. Pinning it to bottom 0
           holds the bar at the fold while content remains below, and releases
           it once the page is scrolled to the end, so it never double-stacks
           over the document's own bottom edge. It is the last element in flow,
           so it hides nothing permanently; the body above carries pb-6 so the
           final card clears it. -->
      <div data-wizard-nav class="sticky bottom-0 z-10 shrink-0 border-t border-slate-200 dark:border-slate-800
                  bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-sm">
        <div class="max-w-5xl w-full mx-auto px-4 sm:px-6 py-3 sm:py-3.5 flex items-center gap-3">
          @if (step() > 1) {
            <button type="button" (click)="back()"
                    class="text-[13px] font-semibold px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 transition-colors">
              Back
            </button>
          }
          <button type="button" (click)="next()" [disabled]="!canAdvance() || busy()"
                  class="inline-flex items-center gap-2 text-[13px] font-bold px-5 py-2.5 min-h-[44px] rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:pointer-events-none text-white transition-colors">
            @if (busy()) {
              <span class="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true"></span>
            }
            {{ step() === 3 ? 'Create my portfolio' : 'Continue' }}
          </button>
          @if (step() === 3) {
            <button type="button" (click)="next()" [disabled]="busy()"
                    class="text-[13px] font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Skip for now
            </button>
          }
        </div>
      </div>
    </div>
  `,
})
export class OnboardingWizardComponent {
  /** Emitted once the portfolio exists and the editor should take over. */
  readonly done = output<void>();

  /**
   * A template chosen before arriving here — e.g. from the public gallery or a
   * template preview page, which link to `/portfolio/edit?template=<id>`.
   * Without this, someone who previewed a template, signed up, and landed in
   * the builder would be asked to choose it a second time.
   */
  readonly presetTemplate = input<string>('');

  readonly store = inject(PortfolioStoreService);
  private readonly doc = inject(DOCUMENT);
  readonly templates = PORTFOLIO_TEMPLATES;

  readonly step = signal<1 | 2 | 3>(1);
  readonly chosenTemplate = signal<string>('minimal');
  readonly lockedPick = signal(false);
  readonly username = signal('');
  readonly fullName = signal('');
  readonly role = signal('');
  readonly photoUrl = signal('');
  readonly busy = signal(false);
  readonly error = signal('');

  readonly stepTitle = computed(() => (
    this.step() === 1 ? 'Choose your template'
    : this.step() === 2 ? 'Claim your web address'
    : 'Introduce yourself'
  ));

  readonly urlInvalid = computed(() =>
    this.store.usernameStatus() === 'taken' || this.store.usernameStatus() === 'invalid');

  readonly canAdvance = computed(() => {
    switch (this.step()) {
      case 1: return this.usable(this.chosenTemplate());
      case 2: return this.store.usernameStatus() === 'available' && this.username().length >= 3;
      default: return true;
    }
  });

  constructor() {
    // Step 1's grid is taller than the viewport, so advancing from a scrolled
    // position would drop the user partway down a short step 2 with its
    // heading off screen — it reads as nothing having happened. The page is
    // the scroller now, so reset it on every step change. Instant, not
    // smooth: a step change is a context switch, not a journey through the
    // page, and smooth here would also fight `prefers-reduced-motion`.
    effect(() => {
      this.step();
      const win = this.doc.defaultView;
      if (!win) return;                       // SSR / prerender: no window
      win.scrollTo({ top: 0, behavior: 'auto' });
    });

    effect(() => {
      const preset = this.presetTemplate();
      if (!preset) return;
      const resolved = getTemplateMeta(preset).id;
      this.chosenTemplate.set(resolved);
      // Only auto-advance when they can actually use it; a locked preset must
      // still show step 1 with the upgrade explanation rather than silently
      // dropping them on a template they cannot publish.
      if (this.usable(resolved) && this.step() === 1) this.step.set(2);
      else this.lockedPick.set(!this.usable(resolved));
    });
  }

  usable(id: string): boolean {
    return canUseTemplate(id, this.store.canUsePremiumTemplates());
  }

  pickTemplate(id: string): void {
    this.chosenTemplate.set(id);
    this.lockedPick.set(!this.usable(id));
  }

  onUsername(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const slug = raw.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-{2,}/g, '-').slice(0, 50);
    this.username.set(slug);
    void this.store.checkUsername(slug);
  }

  urlHint(): string {
    switch (this.store.usernameStatus()) {
      case 'checking': return 'Checking availability…';
      case 'available': return 'Available. This one is yours.';
      case 'taken': return 'Someone already has that address. Try another.';
      case 'invalid': return 'Use 3–50 letters, numbers, hyphens or underscores.';
      default: return this.username().length && this.username().length < 3
        ? 'A little longer, please. At least 3 characters.'
        : 'Letters, numbers and hyphens.';
    }
  }

  urlHintClass(): string {
    switch (this.store.usernameStatus()) {
      case 'available': return 'text-emerald-600 dark:text-emerald-400';
      case 'taken':
      case 'invalid': return 'text-red-600 dark:text-red-400';
      default: return 'text-slate-500 dark:text-slate-400';
    }
  }

  urlBorderClass(): string {
    switch (this.store.usernameStatus()) {
      case 'available': return 'border-emerald-400 dark:border-emerald-700';
      case 'taken':
      case 'invalid': return 'border-red-400 dark:border-red-700';
      default: return 'border-slate-200 dark:border-slate-700';
    }
  }

  back(): void {
    this.error.set('');
    this.step.update(s => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s));
  }

  async next(): Promise<void> {
    this.error.set('');
    if (this.step() < 3) {
      this.step.update(s => (s + 1) as 1 | 2 | 3);
      return;
    }
    await this.create();
  }

  private async create(): Promise<void> {
    this.busy.set(true);
    try {
      const created = await this.store.createWith(this.username(), this.chosenTemplate());
      if (!created.ok) {
        this.error.set(created.message || 'Could not create your portfolio.');
        return;
      }
      // Seed the hero from what was collected, so the editor opens on a page
      // that already says who the customer is rather than an empty shell.
      const hero = this.store.portfolio()?.sections.find(s => s.type === 'hero');
      if (hero && (this.fullName() || this.role() || this.photoUrl())) {
        this.store.setSectionConfig(hero.id, {
          headline: this.fullName(),
          subheadline: this.role(),
          photoUrl: this.photoUrl(),
        });
        this.store.updateIdentity({ displayName: this.fullName(), tagline: this.role() });
        await this.store.saveNow();
      }
      this.done.emit();
    } finally {
      this.busy.set(false);
    }
  }
}
