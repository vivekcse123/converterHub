import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { FONT_CLASS, initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Noir — "dark technical".
 *
 * Distinct from Aurora structurally, not just by colour: a full-bleed hero
 * over a gradient mesh, a year-rail experience list, and projects as glass
 * cards on a 2-up grid. Dark-only by design.
 */
@Component({
  selector: 'app-noir-theme',
  standalone: true,
  imports: [SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-[#07070b] text-slate-300 min-h-full relative overflow-hidden" [class]="fontClass()">

      <!-- Gradient mesh, fixed behind the content -->
      <div class="pointer-events-none absolute inset-x-0 top-0 h-[540px] opacity-50"
           [style.background]="'radial-gradient(60% 60% at 20% 0%, ' + accent() + '55 0%, transparent 70%), radial-gradient(50% 50% at 85% 10%, #22d3ee33 0%, transparent 70%)'"></div>

      <div class="relative">
        <app-site-nav [portfolio]="portfolio()" tone="dark" [widthClass]="widthClass()" />

        @for (section of sections(); track section.id) {
          <section [id]="section.id" [class]="sectionPad(section)">
            <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
              @switch (section.type) {

                <!-- Full-bleed hero, photo as a soft disc behind the type -->
                @case ('hero') {
                  <div class="max-w-3xl">
                    @if (heroCfg(section).photoUrl) {
                      <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                           class="w-20 h-20 rounded-full object-cover ring-2 ring-white/10 mb-8">
                    }
                    <h1 class="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.02] text-white">
                      {{ heroCfg(section).headline || 'Your name or headline' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-6 text-lg sm:text-xl leading-relaxed text-slate-400 max-w-2xl">
                        {{ heroCfg(section).subheadline }}
                      </p>
                    }
                    <div class="mt-10 flex flex-wrap items-center gap-3">
                      @if (heroCfg(section).ctaLabel) {
                        <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                           class="px-6 py-3 rounded-xl text-sm font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5"
                           [style.background]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                      }
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="px-5 py-3 rounded-xl text-sm font-medium bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 transition-colors">
                          {{ l.label }}
                        </a>
                      }
                    </div>
                  </div>
                }

                @case ('about') {
                  <div class="max-w-3xl">
                    <h2 class="label" [style.color]="accent()">About</h2>
                    <div class="mt-5 text-xl leading-relaxed text-slate-300 whitespace-pre-line"
                         [innerHTML]="aboutCfg(section).body"></div>
                    @if (aboutCfg(section).highlights.length) {
                      <div class="mt-8 flex flex-wrap gap-3">
                        @for (h of aboutCfg(section).highlights; track h) {
                          <span class="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-slate-300">{{ h }}</span>
                        }
                      </div>
                    }
                  </div>
                }

                <!-- Dense tag cloud rather than Aurora's labelled rows -->
                @case ('skills') {
                  <div>
                    <h2 class="label mb-6" [style.color]="accent()">Stack</h2>
                    @for (group of skillsCfg(section).groups; track group.id) {
                      <div class="mb-6 last:mb-0">
                        <p class="text-xs uppercase tracking-wider text-slate-500 mb-3">{{ group.label }}</p>
                        <div class="flex flex-wrap gap-2">
                          @for (item of group.items; track item.name) {
                            <span class="px-3 py-1.5 rounded-lg text-sm bg-white/[0.04] border border-white/10 text-slate-200">{{ item.name }}</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                }

                <!-- Year rail: dates in a fixed left column -->
                @case ('experience') {
                  <div>
                    <h2 class="label mb-8" [style.color]="accent()">Experience</h2>
                    <div class="divide-y divide-white/10">
                      @for (item of experienceCfg(section).items; track $index) {
                        <div class="grid sm:grid-cols-[130px_minmax(0,1fr)] gap-x-8 gap-y-2 py-7 first:pt-0">
                          <p class="text-sm text-slate-500 tabular-nums">
                            {{ item.startDate }}<br class="hidden sm:block">
                            <span class="sm:hidden"> – </span>{{ item.current ? 'Present' : item.endDate }}
                          </p>
                          <div>
                            <p class="text-lg font-semibold text-white">{{ item.role }}</p>
                            <p class="text-sm" [style.color]="accent()">{{ item.company }}</p>
                            @if (item.bullets.length) {
                              <ul class="mt-3 space-y-1.5">
                                @for (b of item.bullets; track $index) {
                                  <li class="text-sm leading-relaxed text-slate-400">{{ b }}</li>
                                }
                              </ul>
                            }
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }

                <!-- Glass cards with a hover glow -->
                @case ('projects') {
                  <div>
                    <h2 class="label mb-8" [style.color]="accent()">Work</h2>
                    <div class="grid sm:grid-cols-2 gap-5">
                      @for (item of projectsCfg(section).items; track $index) {
                        <article class="group relative rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden backdrop-blur transition-all hover:border-white/25 hover:-translate-y-1">
                          <div class="absolute inset-x-0 -top-px h-px opacity-0 group-hover:opacity-100 transition-opacity"
                               [style.background]="'linear-gradient(90deg, transparent, ' + accent() + ', transparent)'"></div>
                          @if (item.imageUrl) {
                            <div class="aspect-[16/10] overflow-hidden">
                              <img [src]="resolveMediaUrl(item.imageUrl)" alt=""
                                   class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity">
                            </div>
                          }
                          <div class="p-6">
                            <h3 class="text-base font-semibold text-white">{{ item.title }}</h3>
                            @if (item.description) {
                              <p class="mt-2 text-sm leading-relaxed text-slate-400">{{ item.description }}</p>
                            }
                            @if (item.tags.length) {
                              <div class="mt-4 flex flex-wrap gap-1.5">
                                @for (t of item.tags; track t) {
                                  <span class="text-[11px] px-2 py-1 rounded-md bg-white/5 text-slate-400">{{ t }}</span>
                                }
                              </div>
                            }
                            @if (item.url || item.githubUrl) {
                              <div class="mt-5 flex gap-4">
                                @if (item.url) {
                                  <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                     class="text-sm font-semibold" [style.color]="accent()">Live →</a>
                                }
                                @if (item.githubUrl) {
                                  <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                     class="text-sm text-slate-400 hover:text-white transition-colors">Source</a>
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
                  <div>
                    <h2 class="label mb-6" [style.color]="accent()">Education</h2>
                    <div class="space-y-4">
                      @for (item of educationCfg(section).items; track $index) {
                        <div class="flex items-baseline justify-between gap-6">
                          <div>
                            <p class="text-base font-semibold text-white">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                            <p class="text-sm text-slate-400">{{ item.institution }}</p>
                          </div>
                          <p class="text-xs text-slate-500 whitespace-nowrap">{{ item.startDate }} – {{ item.endDate }}</p>
                        </div>
                      }
                    </div>
                  </div>
                }

                @case ('testimonials') {
                  <div>
                    <h2 class="label mb-8" [style.color]="accent()">Testimonials</h2>
                    <div class="grid sm:grid-cols-2 gap-5">
                      @for (item of testimonialsCfg(section).items; track $index) {
                        <figure class="p-6 rounded-2xl bg-white/[0.04] border border-white/10">
                          <blockquote class="text-base leading-relaxed text-slate-200">"{{ item.quote }}"</blockquote>
                          <figcaption class="mt-5 flex items-center gap-3">
                            @if (item.avatarUrl) {
                              <img [src]="resolveMediaUrl(item.avatarUrl)" alt="" class="w-9 h-9 rounded-full object-cover">
                            } @else {
                              <div class="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                                   [style.background]="accent()">{{ initials(item.author) }}</div>
                            }
                            <div>
                              <p class="text-sm font-semibold text-white">{{ item.author }}</p>
                              <p class="text-xs text-slate-500">{{ item.role }}</p>
                            </div>
                          </figcaption>
                        </figure>
                      }
                    </div>
                  </div>
                }

                @case ('contact') {
                  <div class="rounded-3xl border border-white/10 bg-white/[0.03] px-8 py-14 sm:px-14 text-center backdrop-blur">
                    <h2 class="text-3xl sm:text-4xl font-bold tracking-tight text-white">{{ contactHeading(section) }}</h2>
                    <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                      @if (contactCfg(section).showEmail && portfolio().email) {
                        <a [href]="normalizeUrl(portfolio().email)"
                           class="px-6 py-3 rounded-xl text-sm font-semibold text-white"
                           [style.background]="accent()">{{ portfolio().email }}</a>
                      }
                      @if (contactCfg(section).showPhone && portfolio().phone) {
                        <a [href]="normalizeUrl(portfolio().phone)"
                           class="px-6 py-3 rounded-xl text-sm font-medium bg-white/5 border border-white/10 text-slate-200">{{ portfolio().phone }}</a>
                      }
                    </div>
                    @if (contactCfg(section).showSocial && links().length) {
                      <div class="mt-6 flex flex-wrap items-center justify-center gap-5">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener"
                             class="text-sm text-slate-400 hover:text-white transition-colors">{{ l.label }}</a>
                        }
                      </div>
                    }
                  </div>
                }
              }
            </div>
          </section>
        }

        <footer class="border-t border-white/10">
          <div class="mx-auto px-6 sm:px-10 py-8 text-sm text-slate-600" [class]="widthClass()">
            © {{ year }} {{ portfolio().displayName || portfolio().username }}
          </div>
        </footer>
      </div>
    </div>
  `,
  styles: [`
    .label { @apply text-[11px] font-bold uppercase tracking-[0.2em]; }
  `],
})
export class NoirThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#7c3aed'; }
  accentLight(): string { return this.accent(); }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-5xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-20 pb-24 sm:pt-28 sm:pb-32' : 'py-14 sm:py-20';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Let’s build something';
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
