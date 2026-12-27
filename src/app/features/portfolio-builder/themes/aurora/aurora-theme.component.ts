import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { FONT_CLASS, initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Aurora — "minimal professional".
 *
 * Rebuilt from a single narrow centred column (which read as a document) into
 * an actual personal site: sticky navigation, an asymmetric two-column hero,
 * a labelled section rhythm, real project cards and a contact band. The
 * restraint lives in the type and spacing, not in the absence of layout.
 */
@Component({
  selector: 'app-aurora-theme',
  standalone: true,
  imports: [SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <!-- The 'dark' class must sit on an ANCESTOR: Tailwind's dark: variant
         compiles to '.dark &', so putting the class on the same element that
         carries the dark: utilities leaves the element itself light while its
         descendants go dark - which rendered white heading text on a pale tint.
         Note: never use backticks in a comment inside a template literal. -->
    <div [class.dark]="isDark()">
    <div id="top" class="bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 min-h-full"
         [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()"
                    [tone]="isDark() ? 'dark' : 'light'"
                    [widthClass]="widthClass()" />

      @for (section of sections(); track section.id) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- ── Hero: asymmetric, not a centred stack ─────────────── -->
              @case ('hero') {
                <div class="grid md:grid-cols-[minmax(0,1fr)_auto] gap-10 md:gap-16 items-center">
                  <div>
                    <p class="eyebrow mb-4" [style.color]="accent()">Portfolio</p>
                    <h1 class="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05] text-slate-900 dark:text-white">
                      {{ heroCfg(section).headline || 'Your name or headline' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-5 text-lg leading-relaxed text-slate-500 dark:text-slate-400 max-w-xl">
                        {{ heroCfg(section).subheadline }}
                      </p>
                    }
                    <div class="mt-8 flex flex-wrap items-center gap-3">
                      @if (heroCfg(section).ctaLabel) {
                        <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                           class="px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90"
                           [style.background]="accent()">
                          {{ heroCfg(section).ctaLabel }}
                        </a>
                      }
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="px-4 py-2.5 rounded-full text-sm font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-400 dark:hover:border-slate-600 transition-colors">
                          {{ l.label }}
                        </a>
                      }
                    </div>
                  </div>

                  <div class="order-first md:order-last">
                    @if (heroCfg(section).photoUrl) {
                      <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                           class="w-32 h-32 md:w-56 md:h-56 rounded-2xl object-cover ring-1 ring-slate-200 dark:ring-slate-800">
                    } @else {
                      <div class="w-32 h-32 md:w-56 md:h-56 rounded-2xl flex items-center justify-center text-4xl font-bold text-white"
                           [style.background]="accent()">{{ initials(heroCfg(section).headline) }}</div>
                    }
                  </div>
                </div>
              }

              @case ('about') {
                <div class="grid md:grid-cols-[180px_minmax(0,1fr)] gap-8">
                  <h2 class="eyebrow pt-1" [style.color]="accent()">About</h2>
                  <div>
                    <div class="text-lg leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line"
                         [innerHTML]="aboutCfg(section).body"></div>
                    @if (aboutCfg(section).highlights.length) {
                      <div class="mt-8 grid sm:grid-cols-3 gap-4">
                        @for (h of aboutCfg(section).highlights; track h) {
                          <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                            <p class="text-sm font-medium text-slate-700 dark:text-slate-200">{{ h }}</p>
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('skills') {
                <div class="grid md:grid-cols-[180px_minmax(0,1fr)] gap-8">
                  <h2 class="eyebrow pt-1" [style.color]="accent()">Skills</h2>
                  <div class="space-y-6">
                    @for (group of skillsCfg(section).groups; track group.id) {
                      <div>
                        <p class="text-sm font-semibold text-slate-900 dark:text-white mb-2.5">{{ group.label }}</p>
                        <div class="flex flex-wrap gap-2">
                          @for (item of group.items; track item.name) {
                            <span class="px-3 py-1.5 rounded-lg text-sm bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300">
                              {{ item.name }}
                            </span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- ── Experience: a timeline, not a bullet dump ──────────── -->
              @case ('experience') {
                <div class="grid md:grid-cols-[180px_minmax(0,1fr)] gap-8">
                  <h2 class="eyebrow pt-1" [style.color]="accent()">Experience</h2>
                  <div class="relative pl-6 border-l border-slate-200 dark:border-slate-800 space-y-10">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div class="relative">
                        <span class="absolute -left-[1.655rem] top-1.5 w-2.5 h-2.5 rounded-full ring-4 ring-white dark:ring-slate-950"
                              [style.background]="accent()"></span>
                        <p class="text-xs text-slate-400 dark:text-slate-500">
                          {{ item.startDate }} – {{ item.current ? 'Present' : item.endDate }}
                        </p>
                        <p class="mt-1 text-base font-semibold text-slate-900 dark:text-white">{{ item.role }}</p>
                        <p class="text-sm text-slate-500 dark:text-slate-400">{{ item.company }}</p>
                        @if (item.bullets.length) {
                          <ul class="mt-3 space-y-1.5">
                            @for (b of item.bullets; track $index) {
                              <li class="text-sm leading-relaxed text-slate-600 dark:text-slate-300 pl-4 relative
                                         before:absolute before:left-0 before:top-2 before:w-1.5 before:h-px before:bg-slate-300 dark:before:bg-slate-700">
                                {{ b }}
                              </li>
                            }
                          </ul>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- ── Projects: real cards with cover, tags and links ────── -->
              @case ('projects') {
                <div>
                  <h2 class="eyebrow mb-8" [style.color]="accent()">Selected work</h2>
                  <div class="grid sm:grid-cols-2 gap-6">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article class="group rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-shadow hover:shadow-lg">
                        <div class="aspect-[16/10] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                          @if (item.imageUrl) {
                            <img [src]="resolveMediaUrl(item.imageUrl)" alt=""
                                 class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]">
                          } @else {
                            <div class="w-full h-full flex items-center justify-center text-2xl font-bold opacity-25"
                                 [style.color]="accent()">{{ initials(item.title) }}</div>
                          }
                        </div>
                        <div class="p-5 flex flex-col flex-1">
                          <h3 class="text-base font-semibold text-slate-900 dark:text-white">{{ item.title }}</h3>
                          @if (item.description) {
                            <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{{ item.description }}</p>
                          }
                          @if (item.tags.length) {
                            <div class="mt-4 flex flex-wrap gap-1.5">
                              @for (t of item.tags; track t) {
                                <span class="text-[11px] px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400">{{ t }}</span>
                              }
                            </div>
                          }
                          @if (item.url || item.githubUrl) {
                            <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex gap-4 mt-auto">
                              @if (item.url) {
                                <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                   class="text-sm font-semibold" [style.color]="accent()">View project →</a>
                              }
                              @if (item.githubUrl) {
                                <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                   class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:underline">Source</a>
                              }
                            </div>
                          }
                        </div>
                      </article>
                    }
                  </div>
                </div>
              }

              @case ('education') {
                <div class="grid md:grid-cols-[180px_minmax(0,1fr)] gap-8">
                  <h2 class="eyebrow pt-1" [style.color]="accent()">Education</h2>
                  <div class="space-y-5">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="flex items-baseline justify-between gap-6">
                        <div>
                          <p class="text-base font-semibold text-slate-900 dark:text-white">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                          <p class="text-sm text-slate-500 dark:text-slate-400">{{ item.institution }}</p>
                        </div>
                        <p class="text-xs text-slate-400 whitespace-nowrap">{{ item.startDate }} – {{ item.endDate }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('testimonials') {
                <div>
                  <h2 class="eyebrow mb-8" [style.color]="accent()">Testimonials</h2>
                  <div class="grid sm:grid-cols-2 gap-6">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60">
                        <blockquote class="text-base leading-relaxed text-slate-700 dark:text-slate-200">"{{ item.quote }}"</blockquote>
                        <figcaption class="mt-5 flex items-center gap-3">
                          @if (item.avatarUrl) {
                            <img [src]="resolveMediaUrl(item.avatarUrl)" alt="" class="w-9 h-9 rounded-full object-cover">
                          } @else {
                            <div class="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                                 [style.background]="accent()">{{ initials(item.author) }}</div>
                          }
                          <div>
                            <p class="text-sm font-semibold text-slate-900 dark:text-white">{{ item.author }}</p>
                            <p class="text-xs text-slate-500 dark:text-slate-400">{{ item.role }}</p>
                          </div>
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              <!-- ── Contact: a closing band, not a paragraph ───────────── -->
              @case ('contact') {
                <div class="rounded-3xl px-8 py-12 sm:px-14 sm:py-16 text-center"
                     [style.background]="accent() + '0f'">
                  <h2 class="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {{ contactHeading(section) }}
                  </h2>
                  <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="px-5 py-2.5 rounded-full text-sm font-semibold text-white transition-opacity hover:opacity-90"
                         [style.background]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="px-5 py-2.5 rounded-full text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                        {{ portfolio().phone }}
                      </a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-6 flex flex-wrap items-center justify-center gap-5">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-sm font-medium text-slate-500 dark:text-slate-400 hover:underline">{{ l.label }}</a>
                      }
                    </div>
                  }
                </div>
              }
            }
          </div>
        </section>
      }

      <footer class="border-t border-slate-200 dark:border-slate-800 mt-8">
        <div class="mx-auto px-6 sm:px-10 py-8 text-sm text-slate-400" [class]="widthClass()">
          © {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
    </div>
  `,
  styles: [`
    .eyebrow { @apply text-[11px] font-bold uppercase tracking-[0.15em]; }
  `],
})
export class AuroraThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#4f46e5'; }
  isDark(): boolean { return this.portfolio().theme.mode === 'dark'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-5xl'; }

  /** The hero carries the page's top spacing; later sections share a rhythm. */
  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-16 pb-20 sm:pt-24 sm:pb-28' : 'py-14 sm:py-20';
  }

  /** Section heading for the closing contact band, with a sensible default. */
  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Let\u2019s work together';
  }

  initials = initials;
  resolveMediaUrl = resolveMediaUrl;
  normalizeUrl = normalizeUrl;
  links() { return socialLinks(this.portfolio()); }

  heroCfg(s: PortfolioSection): HeroConfig { return s.config as HeroConfig; }
  aboutCfg(s: PortfolioSection): AboutConfig { return s.config as AboutConfig; }
  skillsCfg(s: PortfolioSection): SkillsConfig { return s.config as SkillsConfig; }
  experienceCfg(s: PortfolioSection): ExperienceConfig { return s.config as ExperienceConfig; }
  projectsCfg(s: PortfolioSection): ProjectsConfig { return s.config as ProjectsConfig; }
  educationCfg(s: PortfolioSection): EducationConfig { return s.config as EducationConfig; }
  testimonialsCfg(s: PortfolioSection): TestimonialsConfig { return s.config as TestimonialsConfig; }
  contactCfg(s: PortfolioSection): ContactConfig { return s.config as ContactConfig; }
}
