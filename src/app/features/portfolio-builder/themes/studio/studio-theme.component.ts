import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { FONT_CLASS, initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Studio — "creative designer".
 *
 * Its own structure: oversized display type bleeding to the edges, and work
 * shown as full-width alternating case-study rows rather than a card grid,
 * so each project gets real presence. About is a pull quote, not body copy.
 */
@Component({
  selector: 'app-studio-theme',
  standalone: true,
  imports: [SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-[#faf7f2] text-neutral-900 min-h-full" [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()" tone="light" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id; let i = $index) {
        <section [id]="section.id" [class]="sectionPad(section)">
          @switch (section.type) {

            <!-- Hero: display type to the edge, photo as an offset slab -->
            @case ('hero') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <div class="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-10 lg:gap-16 items-end">
                  <div>
                    <p class="kicker mb-6" [style.color]="accent()">Selected work &amp; studio practice</p>
                    <h1 class="text-[13vw] sm:text-[9vw] lg:text-[6.5rem] font-black uppercase leading-[0.86] tracking-[-0.03em]">
                      {{ heroCfg(section).headline || 'Your name' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-8 text-xl sm:text-2xl leading-snug text-neutral-600 max-w-xl">
                        {{ heroCfg(section).subheadline }}
                      </p>
                    }
                    <div class="mt-10 flex flex-wrap items-center gap-3">
                      @if (heroCfg(section).ctaLabel) {
                        <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                           class="px-7 py-3.5 rounded-full text-sm font-bold text-white transition-transform hover:-translate-y-0.5"
                           [style.background]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                      }
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="px-5 py-3.5 rounded-full text-sm font-semibold border-2 border-neutral-900 hover:bg-neutral-900 hover:text-white transition-colors">
                          {{ l.label }}
                        </a>
                      }
                    </div>
                  </div>
                  @if (heroCfg(section).photoUrl) {
                    <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                         class="w-full aspect-[4/5] object-cover rounded-[2rem] rotate-2">
                  }
                </div>
              </div>
            }

            <!-- About as a pull quote -->
            @case ('about') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <div class="border-t-4 border-neutral-900 pt-10">
                  <p class="kicker mb-8" [style.color]="accent()">About</p>
                  <div class="text-2xl sm:text-4xl font-semibold leading-[1.25] tracking-tight max-w-4xl whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <div class="mt-12 grid sm:grid-cols-3 gap-px bg-neutral-300">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <div class="bg-[#faf7f2] p-6">
                          <p class="text-base font-semibold">{{ h }}</p>
                        </div>
                      }
                    </div>
                  }
                </div>
              </div>
            }

            @case ('skills') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <p class="kicker mb-8" [style.color]="accent()">Capabilities</p>
                <div class="space-y-8">
                  @for (group of skillsCfg(section).groups; track group.id) {
                    <div class="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-4 border-b border-neutral-300 pb-7">
                      <p class="text-sm font-bold uppercase tracking-wider text-neutral-500">{{ group.label }}</p>
                      <p class="text-xl leading-relaxed">{{ joinNames(group.items) }}</p>
                    </div>
                  }
                </div>
              </div>
            }

            @case ('experience') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <p class="kicker mb-8" [style.color]="accent()">Experience</p>
                <div class="space-y-10">
                  @for (item of experienceCfg(section).items; track $index) {
                    <div class="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-4">
                      <p class="text-sm font-bold uppercase tracking-wider text-neutral-500">
                        {{ item.startDate }} — {{ item.current ? 'Now' : item.endDate }}
                      </p>
                      <div>
                        <p class="text-2xl font-bold tracking-tight">{{ item.role }}</p>
                        <p class="text-base text-neutral-500">{{ item.company }}</p>
                        @if (item.bullets.length) {
                          <ul class="mt-4 space-y-2">
                            @for (b of item.bullets; track $index) {
                              <li class="text-base leading-relaxed text-neutral-700">{{ b }}</li>
                            }
                          </ul>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Work: alternating full-width case-study rows -->
            @case ('projects') {
              <div>
                <div class="mx-auto px-6 sm:px-10 mb-12" [class]="widthClass()">
                  <p class="kicker" [style.color]="accent()">Selected work</p>
                </div>
                <div class="space-y-20 sm:space-y-28">
                  @for (item of projectsCfg(section).items; track $index; let odd = $odd) {
                    <article class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                      <div class="grid lg:grid-cols-2 gap-8 lg:gap-14 items-center">
                        <div class="overflow-hidden rounded-[1.75rem] bg-neutral-200 aspect-[4/3]"
                             [class.lg:order-2]="odd">
                          @if (item.imageUrl) {
                            <img [src]="resolveMediaUrl(item.imageUrl)" alt="" class="w-full h-full object-cover">
                          } @else {
                            <div class="w-full h-full flex items-center justify-center text-6xl font-black opacity-20"
                                 [style.color]="accent()">{{ initials(item.title) }}</div>
                          }
                        </div>
                        <div [class.lg:order-1]="odd">
                          <h3 class="text-3xl sm:text-4xl font-black tracking-tight leading-tight">{{ item.title }}</h3>
                          @if (item.description) {
                            <p class="mt-5 text-lg leading-relaxed text-neutral-600">{{ item.description }}</p>
                          }
                          @if (item.tags.length) {
                            <div class="mt-6 flex flex-wrap gap-2">
                              @for (t of item.tags; track t) {
                                <span class="text-xs font-semibold uppercase tracking-wider px-3 py-1.5 rounded-full border border-neutral-400 text-neutral-600">{{ t }}</span>
                              }
                            </div>
                          }
                          @if (item.url || item.githubUrl) {
                            <div class="mt-8 flex gap-5">
                              @if (item.url) {
                                <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                   class="text-base font-bold underline underline-offset-[6px] decoration-2"
                                   [style.text-decoration-color]="accent()">View case study</a>
                              }
                              @if (item.githubUrl) {
                                <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                   class="text-base text-neutral-500 hover:text-neutral-900 transition-colors">Source</a>
                              }
                            </div>
                          }
                        </div>
                      </div>
                    </article>
                  }
                </div>
              </div>
            }

            @case ('education') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <p class="kicker mb-8" [style.color]="accent()">Education</p>
                <div class="space-y-6">
                  @for (item of educationCfg(section).items; track $index) {
                    <div class="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-4 border-b border-neutral-300 pb-5">
                      <p class="text-sm font-bold uppercase tracking-wider text-neutral-500">{{ item.startDate }} — {{ item.endDate }}</p>
                      <div>
                        <p class="text-xl font-bold">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                        <p class="text-base text-neutral-500">{{ item.institution }}</p>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            @case ('testimonials') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <p class="kicker mb-10" [style.color]="accent()">What people say</p>
                <div class="space-y-14">
                  @for (item of testimonialsCfg(section).items; track $index) {
                    <figure class="max-w-4xl">
                      <blockquote class="text-2xl sm:text-3xl font-semibold leading-snug tracking-tight">
                        "{{ item.quote }}"
                      </blockquote>
                      <figcaption class="mt-5 text-base text-neutral-500">
                        {{ item.author }}@if (item.role) {, {{ item.role }}}
                      </figcaption>
                    </figure>
                  }
                </div>
              </div>
            }

            @case ('contact') {
              <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
                <div class="rounded-[2rem] p-10 sm:p-16 text-white" [style.background]="accent()">
                  <h2 class="text-4xl sm:text-6xl font-black uppercase tracking-tight leading-[0.95]">
                    {{ contactHeading(section) }}
                  </h2>
                  <div class="mt-10 flex flex-wrap items-center gap-4">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="px-7 py-3.5 rounded-full bg-white text-neutral-900 text-sm font-bold">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="px-7 py-3.5 rounded-full border-2 border-white/60 text-sm font-semibold">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-8 flex flex-wrap gap-6">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-sm font-semibold underline underline-offset-4 opacity-90 hover:opacity-100">{{ l.label }}</a>
                      }
                    </div>
                  }
                </div>
              </div>
            }
          }
        </section>
      }

      <footer class="border-t border-neutral-300">
        <div class="mx-auto px-6 sm:px-10 py-10 text-sm text-neutral-500" [class]="widthClass()">
          © {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .kicker { @apply text-xs font-bold uppercase tracking-[0.22em]; }
  `],
})
export class StudioThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#e11d48'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-4xl' : 'max-w-6xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-16 pb-24 sm:pt-24 sm:pb-32' : 'py-16 sm:py-24';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Let’s make something';
  }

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
