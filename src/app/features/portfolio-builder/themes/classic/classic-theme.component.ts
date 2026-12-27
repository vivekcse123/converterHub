import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { FONT_CLASS, initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Classic — "executive".
 *
 * Authority through typography rather than ornament: a centred serif masthead
 * with rules, centred section headings, and formal two-column entries. The
 * only theme with no cards and no rounded corners anywhere — deliberately.
 */
@Component({
  selector: 'app-classic-theme',
  standalone: true,
  imports: [SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-white text-neutral-800 min-h-full" [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()" tone="light" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- Centred masthead between double rules -->
              @case ('hero') {
                <div class="text-center">
                  @if (heroCfg(section).photoUrl) {
                    <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                         class="w-28 h-28 object-cover mx-auto mb-8 grayscale">
                  }
                  <div class="border-y-2 border-neutral-900 py-8">
                    <h1 class="font-georgia text-4xl sm:text-6xl tracking-[0.02em] leading-tight">
                      {{ heroCfg(section).headline || 'Your name' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-5 text-base sm:text-lg uppercase tracking-[0.18em] text-neutral-500">
                        {{ heroCfg(section).subheadline }}
                      </p>
                    }
                  </div>
                  <div class="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
                    @if (heroCfg(section).ctaLabel) {
                      <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                         class="px-8 py-3 text-sm font-semibold uppercase tracking-widest text-white"
                         [style.background]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                    }
                    @for (l of links(); track l.key) {
                      <a [href]="l.url" target="_blank" rel="noopener"
                         class="text-sm uppercase tracking-widest text-neutral-600 hover:text-neutral-900 border-b border-neutral-300 pb-0.5 transition-colors">
                        {{ l.label }}
                      </a>
                    }
                  </div>
                </div>
              }

              @case ('about') {
                <div>
                  <h2 class="rule-heading">Profile</h2>
                  <div class="mt-8 font-georgia text-lg leading-[1.85] text-neutral-700 max-w-3xl mx-auto whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <ul class="mt-9 max-w-3xl mx-auto grid sm:grid-cols-3 gap-y-3 gap-x-8 text-center">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <li class="text-sm uppercase tracking-wider text-neutral-600 border-t border-neutral-300 pt-3">{{ h }}</li>
                      }
                    </ul>
                  }
                </div>
              }

              @case ('skills') {
                <div>
                  <h2 class="rule-heading">Areas of Expertise</h2>
                  <div class="mt-8 max-w-3xl mx-auto space-y-5">
                    @for (group of skillsCfg(section).groups; track group.id) {
                      <div class="text-center">
                        <p class="text-xs uppercase tracking-[0.18em] text-neutral-400">{{ group.label }}</p>
                        <p class="mt-1.5 font-georgia text-lg text-neutral-800">{{ joinNames(group.items) }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('experience') {
                <div>
                  <h2 class="rule-heading">Professional Experience</h2>
                  <div class="mt-10 max-w-3xl mx-auto space-y-10">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div>
                        <div class="flex items-baseline justify-between gap-6 border-b border-neutral-200 pb-1.5">
                          <p class="font-georgia text-xl">{{ item.role }}</p>
                          <p class="text-xs uppercase tracking-widest text-neutral-400 whitespace-nowrap">
                            {{ item.startDate }} – {{ item.current ? 'Present' : item.endDate }}
                          </p>
                        </div>
                        <p class="mt-1.5 text-sm uppercase tracking-[0.14em]" [style.color]="accent()">{{ item.company }}</p>
                        @if (item.bullets.length) {
                          <ul class="mt-3 space-y-2">
                            @for (b of item.bullets; track $index) {
                              <li class="text-base leading-relaxed text-neutral-700 pl-5 relative
                                         before:absolute before:left-0 before:content-['—'] before:text-neutral-400">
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

              <!-- No cards: numbered formal entries -->
              @case ('projects') {
                <div>
                  <h2 class="rule-heading">Selected Engagements</h2>
                  <div class="mt-10 max-w-3xl mx-auto divide-y divide-neutral-200">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article class="py-8 first:pt-0 grid sm:grid-cols-[3rem_minmax(0,1fr)] gap-5">
                        <p class="font-georgia text-2xl text-neutral-300">{{ pad($index + 1) }}</p>
                        <div>
                          <h3 class="font-georgia text-xl">{{ item.title }}</h3>
                          @if (item.description) {
                            <p class="mt-2 text-base leading-relaxed text-neutral-600">{{ item.description }}</p>
                          }
                          @if (item.tags.length) {
                            <p class="mt-3 text-xs uppercase tracking-wider text-neutral-400">{{ item.tags.join(' · ') }}</p>
                          }
                          @if (item.url || item.githubUrl) {
                            <div class="mt-4 flex gap-6">
                              @if (item.url) {
                                <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                   class="text-sm uppercase tracking-widest border-b pb-0.5"
                                   [style.color]="accent()" [style.border-color]="accent()">View</a>
                              }
                              @if (item.githubUrl) {
                                <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                   class="text-sm uppercase tracking-widest text-neutral-500 border-b border-neutral-300 pb-0.5">Source</a>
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
                  <h2 class="rule-heading">Education</h2>
                  <div class="mt-9 max-w-3xl mx-auto space-y-5">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="flex items-baseline justify-between gap-6">
                        <div>
                          <p class="font-georgia text-lg">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                          <p class="text-sm text-neutral-500">{{ item.institution }}</p>
                        </div>
                        <p class="text-xs uppercase tracking-widest text-neutral-400 whitespace-nowrap">{{ item.startDate }} – {{ item.endDate }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('testimonials') {
                <div>
                  <h2 class="rule-heading">References</h2>
                  <div class="mt-10 max-w-3xl mx-auto space-y-10">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="text-center">
                        <blockquote class="font-georgia text-xl leading-relaxed text-neutral-700 italic">
                          "{{ item.quote }}"
                        </blockquote>
                        <figcaption class="mt-4 text-xs uppercase tracking-[0.18em] text-neutral-500">
                          {{ item.author }}@if (item.role) { · {{ item.role }}}
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              @case ('contact') {
                <div class="text-center border-y-2 border-neutral-900 py-14">
                  <h2 class="font-georgia text-3xl sm:text-4xl">{{ contactHeading(section) }}</h2>
                  <div class="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="text-base tracking-wide border-b-2 pb-1"
                         [style.color]="accent()" [style.border-color]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="text-base tracking-wide text-neutral-600 border-b border-neutral-300 pb-1">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-7 flex flex-wrap justify-center gap-x-8 gap-y-2">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-xs uppercase tracking-[0.18em] text-neutral-500 hover:text-neutral-900 transition-colors">{{ l.label }}</a>
                      }
                    </div>
                  }
                </div>
              }
            }
          </div>
        </section>
      }

      <footer class="border-t border-neutral-200">
        <div class="mx-auto px-6 sm:px-10 py-8 text-center text-xs uppercase tracking-[0.18em] text-neutral-400" [class]="widthClass()">
          © {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .rule-heading {
      @apply font-georgia text-center text-2xl relative;
    }
    .rule-heading::before,
    .rule-heading::after {
      content: '';
      @apply block w-12 h-px bg-neutral-300 mx-auto;
    }
    .rule-heading::before { @apply mb-4; }
    .rule-heading::after  { @apply mt-4; }
  `],
})
export class ClassicThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#1e3a8a'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-2xl' : 'max-w-4xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-16 pb-16 sm:pt-24 sm:pb-20' : 'py-14 sm:py-18';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Get in touch';
  }

  pad(n: number): string { return n < 10 ? `0${n}` : String(n); }
  joinNames(items: { name: string }[]): string { return items.map(i => i.name).join(' · '); }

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
