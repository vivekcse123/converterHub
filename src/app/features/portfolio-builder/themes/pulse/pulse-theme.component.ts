import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { FONT_CLASS, initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { ScrollRevealDirective } from '../shared/scroll-reveal.directive';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Pulse — "freelancer".
 *
 * Sells a service rather than listing a career: an availability badge, skills
 * reframed as what you can be hired to do, testimonials given real weight
 * ahead of the work, and a booking-style closing CTA. Animated premium theme,
 * so it keeps the scroll-reveal.
 */
@Component({
  selector: 'app-pulse-theme',
  standalone: true,
  imports: [ScrollRevealDirective, SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-white text-slate-800 min-h-full" [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()" tone="light" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- Availability badge + offer, photo as a soft card -->
              @case ('hero') {
                <div class="grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-12 items-center" [appReveal]="0">
                  <div>
                    <span class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border"
                          [style.color]="accent()" [style.border-color]="accent() + '55'" [style.background]="accent() + '10'">
                      <span class="relative flex w-2 h-2">
                        <span class="absolute inline-flex w-full h-full rounded-full opacity-70 animate-ping" [style.background]="accent()"></span>
                        <span class="relative inline-flex w-2 h-2 rounded-full" [style.background]="accent()"></span>
                      </span>
                      Available for new projects
                    </span>

                    <h1 class="mt-7 text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.05]">
                      {{ heroCfg(section).headline || 'Your name' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-6 text-lg sm:text-xl leading-relaxed text-slate-500 max-w-xl">
                        {{ heroCfg(section).subheadline }}
                      </p>
                    }
                    <div class="mt-9 flex flex-wrap items-center gap-3">
                      @if (heroCfg(section).ctaLabel) {
                        <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                           class="px-6 py-3.5 rounded-xl text-sm font-bold text-white shadow-lg transition-transform hover:-translate-y-0.5"
                           [style.background]="accent()" [style.box-shadow]="'0 10px 30px -10px ' + accent()">
                          {{ heroCfg(section).ctaLabel }}
                        </a>
                      }
                      @if (contactId()) {
                        <a [href]="'#' + contactId()"
                           class="px-6 py-3.5 rounded-xl text-sm font-semibold border-2 border-slate-200 hover:border-slate-400 transition-colors">
                          Book a call
                        </a>
                      }
                    </div>
                    @if (links().length) {
                      <div class="mt-7 flex flex-wrap gap-x-6 gap-y-2">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener"
                             class="text-sm font-medium text-slate-400 hover:text-slate-800 transition-colors">{{ l.label }}</a>
                        }
                      </div>
                    }
                  </div>

                  @if (heroCfg(section).photoUrl) {
                    <div class="relative">
                      <div class="absolute -inset-4 rounded-[2.25rem] opacity-20"
                           [style.background]="'linear-gradient(135deg,' + accent() + ', transparent)'"></div>
                      <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                           class="relative w-full aspect-square object-cover rounded-[2rem] shadow-xl">
                    </div>
                  }
                </div>
              }

              @case ('about') {
                <div class="max-w-3xl" [appReveal]="60">
                  <h2 class="eyebrow" [style.color]="accent()">About</h2>
                  <div class="mt-5 text-xl leading-relaxed text-slate-600 whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <div class="mt-9 grid sm:grid-cols-3 gap-4">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <div class="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                          <p class="text-sm font-semibold text-slate-700">{{ h }}</p>
                        </div>
                      }
                    </div>
                  }
                </div>
              }

              <!-- Skills reframed as hireable services -->
              @case ('skills') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">What I can help with</h2>
                  <div class="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    @for (group of skillsCfg(section).groups; track group.id; let gi = $index) {
                      <div class="p-6 rounded-2xl border border-slate-200 hover:border-slate-300 hover:shadow-md transition-all"
                           [appReveal]="gi * 70">
                        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold mb-4"
                             [style.background]="accent()">{{ pad(gi + 1) }}</div>
                        <p class="text-base font-bold text-slate-900">{{ group.label }}</p>
                        <p class="mt-2 text-sm leading-relaxed text-slate-500">{{ joinNames(group.items) }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('experience') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">Where I've worked</h2>
                  <div class="mt-8 space-y-4">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div class="p-6 rounded-2xl bg-slate-50" [appReveal]="$index * 70">
                        <div class="flex flex-wrap items-baseline justify-between gap-3">
                          <p class="text-lg font-bold text-slate-900">{{ item.role }}
                            <span class="font-medium text-slate-400">at {{ item.company }}</span>
                          </p>
                          <p class="text-xs font-semibold text-slate-400">
                            {{ item.startDate }} – {{ item.current ? 'Present' : item.endDate }}
                          </p>
                        </div>
                        @if (item.bullets.length) {
                          <ul class="mt-3 space-y-1.5">
                            @for (b of item.bullets; track $index) {
                              <li class="text-sm leading-relaxed text-slate-600">{{ b }}</li>
                            }
                          </ul>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('projects') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">Recent projects</h2>
                  <div class="mt-8 grid sm:grid-cols-2 gap-6">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article class="group rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-lg transition-shadow"
                               [appReveal]="$index * 70">
                        <div class="aspect-[16/10] bg-slate-100 overflow-hidden">
                          @if (item.imageUrl) {
                            <img [src]="resolveMediaUrl(item.imageUrl)" alt=""
                                 class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105">
                          } @else {
                            <div class="w-full h-full flex items-center justify-center text-3xl font-extrabold opacity-20"
                                 [style.color]="accent()">{{ initials(item.title) }}</div>
                          }
                        </div>
                        <div class="p-6 flex flex-col flex-1">
                          <h3 class="text-base font-bold text-slate-900">{{ item.title }}</h3>
                          @if (item.description) {
                            <p class="mt-2 text-sm leading-relaxed text-slate-500">{{ item.description }}</p>
                          }
                          @if (item.tags.length) {
                            <div class="mt-4 flex flex-wrap gap-1.5">
                              @for (t of item.tags; track t) {
                                <span class="text-[11px] font-medium px-2 py-1 rounded-md"
                                      [style.color]="accent()" [style.background]="accent() + '14'">{{ t }}</span>
                              }
                            </div>
                          }
                          @if (item.url || item.githubUrl) {
                            <div class="mt-5 pt-4 border-t border-slate-100 flex gap-4 mt-auto">
                              @if (item.url) {
                                <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                   class="text-sm font-bold" [style.color]="accent()">View project →</a>
                              }
                              @if (item.githubUrl) {
                                <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                   class="text-sm text-slate-400 hover:text-slate-700 transition-colors">Source</a>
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
                <div [appReveal]="60">
                  <h2 class="eyebrow" [style.color]="accent()">Education</h2>
                  <div class="mt-6 space-y-4">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="flex items-baseline justify-between gap-6">
                        <div>
                          <p class="text-base font-bold text-slate-900">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                          <p class="text-sm text-slate-500">{{ item.institution }}</p>
                        </div>
                        <p class="text-xs font-semibold text-slate-400 whitespace-nowrap">{{ item.startDate }} – {{ item.endDate }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Testimonials carry weight for a freelancer -->
              @case ('testimonials') {
                <div class="rounded-3xl px-7 py-12 sm:px-12" [style.background]="accent() + '0d'">
                  <h2 class="eyebrow text-center" [style.color]="accent()">Client feedback</h2>
                  <div class="mt-10 grid sm:grid-cols-2 gap-6">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="p-6 rounded-2xl bg-white shadow-sm" [appReveal]="$index * 80">
                        <div class="text-2xl leading-none mb-3" [style.color]="accent()">&ldquo;</div>
                        <blockquote class="text-base leading-relaxed text-slate-700">{{ item.quote }}</blockquote>
                        <figcaption class="mt-5 flex items-center gap-3">
                          @if (item.avatarUrl) {
                            <img [src]="resolveMediaUrl(item.avatarUrl)" alt="" class="w-10 h-10 rounded-full object-cover">
                          } @else {
                            <div class="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white"
                                 [style.background]="accent()">{{ initials(item.author) }}</div>
                          }
                          <div>
                            <p class="text-sm font-bold text-slate-900">{{ item.author }}</p>
                            <p class="text-xs text-slate-500">{{ item.role }}</p>
                          </div>
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              <!-- Booking-style close -->
              @case ('contact') {
                <div class="rounded-3xl px-8 py-14 sm:px-14 text-center text-white" [style.background]="accent()"
                     [appReveal]="40">
                  <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight">{{ contactHeading(section) }}</h2>
                  <p class="mt-4 text-base opacity-80 max-w-xl mx-auto">
                    Usually replies within a day. Tell me about the project and I'll come back with scope and timing.
                  </p>
                  <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="px-7 py-3.5 rounded-xl bg-white text-sm font-bold"
                         [style.color]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="px-7 py-3.5 rounded-xl border-2 border-white/50 text-sm font-semibold">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-7 flex flex-wrap justify-center gap-x-7 gap-y-2">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-sm font-semibold opacity-80 hover:opacity-100 underline underline-offset-4">{{ l.label }}</a>
                      }
                    </div>
                  }
                </div>
              }
            }
          </div>
        </section>
      }

      <footer class="border-t border-slate-100">
        <div class="mx-auto px-6 sm:px-10 py-8 text-sm text-slate-400" [class]="widthClass()">
          &copy; {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .eyebrow { @apply text-[11px] font-bold uppercase tracking-[0.2em]; }
  `],
})
export class PulseThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#2563eb'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-5xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-14 pb-20 sm:pt-20 sm:pb-24' : 'py-12 sm:py-18';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Have a project in mind?';
  }

  contactId(): string | null {
    return this.sections().find(s => s.type === 'contact')?.id ?? null;
  }

  pad(n: number): string { return n < 10 ? `0${n}` : String(n); }
  joinNames(items: { name: string }[]): string { return items.map(i => i.name).join(', '); }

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
