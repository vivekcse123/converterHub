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
 * Folio — "student & graduate".
 *
 * Built for someone whose strongest evidence is coursework, not job history:
 * an "open to opportunities" banner, education presented as a headline credit
 * rather than a footnote, projects as a learning-oriented grid, and a warm
 * rounded register. Animated premium theme, so it keeps the scroll-reveal.
 */
@Component({
  selector: 'app-folio-theme',
  standalone: true,
  imports: [ScrollRevealDirective, SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-[#fbfcfe] text-slate-800 min-h-full" [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()" tone="light" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- Friendly, centred, with an availability banner -->
              @case ('hero') {
                <div class="text-center" [appReveal]="0">
                  @if (heroCfg(section).photoUrl) {
                    <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                         class="w-28 h-28 rounded-full object-cover mx-auto ring-4 ring-white shadow-lg">
                  } @else {
                    <div class="w-28 h-28 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-white shadow-lg"
                         [style.background]="accent()">{{ initials(heroCfg(section).headline) }}</div>
                  }

                  <h1 class="mt-7 text-4xl sm:text-5xl font-extrabold tracking-tight">
                    {{ heroCfg(section).headline || 'Your name' }}
                  </h1>
                  @if (heroCfg(section).subheadline) {
                    <p class="mt-4 text-lg leading-relaxed text-slate-500 max-w-2xl mx-auto">
                      {{ heroCfg(section).subheadline }}
                    </p>
                  }

                  <span class="inline-flex items-center gap-2 mt-7 px-4 py-2 rounded-full text-sm font-semibold"
                        [style.color]="accent()" [style.background]="accent() + '14'">
                    <span class="w-2 h-2 rounded-full" [style.background]="accent()"></span>
                    Open to internships &amp; graduate roles
                  </span>

                  <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                    @if (heroCfg(section).ctaLabel) {
                      <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                         class="px-6 py-3 rounded-full text-sm font-bold text-white shadow-md transition-transform hover:-translate-y-0.5"
                         [style.background]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                    }
                    @for (l of links(); track l.key) {
                      <a [href]="l.url" target="_blank" rel="noopener"
                         class="px-5 py-3 rounded-full text-sm font-semibold bg-white border border-slate-200 hover:border-slate-300 transition-colors">
                        {{ l.label }}
                      </a>
                    }
                  </div>
                </div>
              }

              <!-- Education leads: a headline credit, not a footnote -->
              @case ('education') {
                <div [appReveal]="40">
                  <h2 class="eyebrow" [style.color]="accent()">Education</h2>
                  <div class="mt-6 grid sm:grid-cols-2 gap-5">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="p-7 rounded-3xl bg-white border border-slate-100 shadow-sm">
                        <p class="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {{ item.startDate }} – {{ item.endDate }}
                        </p>
                        <p class="mt-3 text-xl font-extrabold leading-snug text-slate-900">
                          {{ item.degree }}{{ item.field ? ', ' + item.field : '' }}
                        </p>
                        <p class="mt-1.5 text-sm font-medium" [style.color]="accent()">{{ item.institution }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('about') {
                <div class="max-w-3xl" [appReveal]="40">
                  <h2 class="eyebrow" [style.color]="accent()">About me</h2>
                  <div class="mt-5 text-lg leading-[1.8] text-slate-600 whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <div class="mt-8 flex flex-wrap gap-2.5">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <span class="px-4 py-2 rounded-full text-sm font-medium bg-white border border-slate-200">{{ h }}</span>
                      }
                    </div>
                  }
                </div>
              }

              @case ('skills') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">Skills &amp; tools</h2>
                  <div class="mt-6 space-y-5">
                    @for (group of skillsCfg(section).groups; track group.id; let gi = $index) {
                      <div class="p-6 rounded-3xl bg-white border border-slate-100" [appReveal]="gi * 60">
                        <p class="text-sm font-bold text-slate-900 mb-3">{{ group.label }}</p>
                        <div class="flex flex-wrap gap-2">
                          @for (item of group.items; track item.name) {
                            <span class="px-3 py-1.5 rounded-lg text-sm bg-slate-50 border border-slate-100 text-slate-600">{{ item.name }}</span>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Projects framed as what was built and learned -->
              @case ('projects') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">Projects &amp; coursework</h2>
                  <div class="mt-6 grid sm:grid-cols-2 gap-5">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article class="group rounded-3xl bg-white border border-slate-100 overflow-hidden flex flex-col hover:shadow-lg transition-shadow"
                               [appReveal]="$index * 70">
                        <div class="aspect-[16/10] bg-slate-50 overflow-hidden">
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
                                <span class="text-[11px] font-medium px-2 py-1 rounded-md bg-slate-50 text-slate-500">{{ t }}</span>
                              }
                            </div>
                          }
                          @if (item.url || item.githubUrl) {
                            <div class="mt-5 pt-4 border-t border-slate-100 flex gap-4 mt-auto">
                              @if (item.url) {
                                <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                   class="text-sm font-bold" [style.color]="accent()">See it →</a>
                              }
                              @if (item.githubUrl) {
                                <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                   class="text-sm text-slate-400 hover:text-slate-700 transition-colors">Code</a>
                              }
                            </div>
                          }
                        </div>
                      </article>
                    }
                  </div>
                </div>
              }

              @case ('experience') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">Experience</h2>
                  <div class="mt-6 space-y-4">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div class="p-6 rounded-3xl bg-white border border-slate-100" [appReveal]="$index * 60">
                        <div class="flex flex-wrap items-baseline justify-between gap-3">
                          <p class="text-base font-bold text-slate-900">{{ item.role }}
                            <span class="font-medium text-slate-400">· {{ item.company }}</span>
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

              @case ('testimonials') {
                <div>
                  <h2 class="eyebrow" [style.color]="accent()">References</h2>
                  <div class="mt-6 grid sm:grid-cols-2 gap-5">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="p-6 rounded-3xl bg-white border border-slate-100" [appReveal]="$index * 70">
                        <blockquote class="text-base leading-relaxed text-slate-700">&ldquo;{{ item.quote }}&rdquo;</blockquote>
                        <figcaption class="mt-5 flex items-center gap-3">
                          @if (item.avatarUrl) {
                            <img [src]="resolveMediaUrl(item.avatarUrl)" alt="" class="w-9 h-9 rounded-full object-cover">
                          } @else {
                            <div class="w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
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

              @case ('contact') {
                <div class="rounded-[2rem] px-8 py-14 sm:px-14 text-center bg-white border border-slate-100 shadow-sm"
                     [appReveal]="40">
                  <h2 class="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">{{ contactHeading(section) }}</h2>
                  <p class="mt-3 text-base text-slate-500">Happy to talk about internships, graduate roles or collaborations.</p>
                  <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="px-6 py-3 rounded-full text-sm font-bold text-white shadow-md"
                         [style.background]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="px-6 py-3 rounded-full text-sm font-semibold border border-slate-200">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-sm font-medium text-slate-400 hover:text-slate-800 transition-colors">{{ l.label }}</a>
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
        <div class="mx-auto px-6 sm:px-10 py-8 text-sm text-slate-400 text-center" [class]="widthClass()">
          &copy; {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .eyebrow { @apply text-[11px] font-bold uppercase tracking-[0.2em]; }
  `],
})
export class FolioThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  /**
   * Education is promoted above about/skills/experience, because for a student
   * it is the strongest credential — the rest of the order is as authored.
   */
  sections(): PortfolioSection[] {
    const all = visibleSections(this.portfolio());
    const rank = (s: PortfolioSection) => s.type === 'hero' ? 0 : s.type === 'education' ? 1 : 2;
    return [...all].sort((a, b) => rank(a) - rank(b));
  }

  accent(): string { return this.portfolio().theme.accentColor || '#0ea5e9'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-4xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-14 pb-16 sm:pt-20 sm:pb-20' : 'py-10 sm:py-14';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Let’s connect';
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
