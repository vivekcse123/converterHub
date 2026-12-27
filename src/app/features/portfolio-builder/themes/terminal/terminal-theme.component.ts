import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import {
  AboutConfig, ContactConfig, EducationConfig, ExperienceConfig, HeroConfig,
  PortfolioData, PortfolioSection, ProjectsConfig, SkillsConfig, TestimonialsConfig,
} from '../../models/portfolio.model';
import { initials, normalizeUrl, socialLinks, visibleSections } from '../shared/theme-helpers';
import { resolveMediaUrl } from '../../models/portfolio.model';
import { SiteNavComponent } from '../shared/site-nav.component';

/**
 * Terminal — "modern developer".
 *
 * Structurally its own thing: the hero is a terminal window, experience reads
 * as a commit log, and projects are repo cards with a language dot. Monospace
 * throughout regardless of the chosen font, because that is the identity.
 */
@Component({
  selector: 'app-terminal-theme',
  standalone: true,
  imports: [SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-[#0b0e14] text-[#9aa5b1] min-h-full font-mono">

      <app-site-nav [portfolio]="portfolio()" tone="dark" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- Hero rendered as a terminal window -->
              @case ('hero') {
                <div class="rounded-xl border border-white/10 overflow-hidden shadow-2xl">
                  <div class="flex items-center gap-2 px-4 h-10 bg-white/[0.04] border-b border-white/10">
                    <span class="w-3 h-3 rounded-full bg-[#ff5f57]"></span>
                    <span class="w-3 h-3 rounded-full bg-[#febc2e]"></span>
                    <span class="w-3 h-3 rounded-full bg-[#28c840]"></span>
                    <span class="ml-3 text-xs text-slate-500">~/{{ portfolio().username || 'portfolio' }}</span>
                  </div>
                  <div class="p-6 sm:p-10 text-sm leading-7">
                    <p><span [style.color]="accent()">$</span> whoami</p>
                    <h1 class="mt-2 text-3xl sm:text-5xl font-bold text-white leading-tight">
                      {{ heroCfg(section).headline || 'Your name or headline' }}
                    </h1>
                    @if (heroCfg(section).subheadline) {
                      <p class="mt-5"><span [style.color]="accent()">$</span> cat role.txt</p>
                      <p class="mt-1 text-base text-[#b9c2cc] max-w-2xl leading-relaxed">{{ heroCfg(section).subheadline }}</p>
                    }
                    @if (links().length) {
                      <p class="mt-5"><span [style.color]="accent()">$</span> ls links/</p>
                      <div class="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener"
                             class="underline underline-offset-4 hover:text-white transition-colors"
                             [style.color]="accent()">{{ l.label.toLowerCase() }}</a>
                        }
                      </div>
                    }
                    @if (heroCfg(section).ctaLabel) {
                      <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                         class="inline-block mt-7 px-5 py-2.5 rounded-md text-sm font-semibold text-[#0b0e14]"
                         [style.background]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                    }
                    <p class="mt-6 flex items-center gap-1">
                      <span [style.color]="accent()">$</span>
                      <span class="inline-block w-2 h-4 animate-pulse" [style.background]="accent()"></span>
                    </p>
                  </div>
                </div>
              }

              @case ('about') {
                <div>
                  <h2 class="cmt mb-4">// about</h2>
                  <div class="text-base leading-relaxed text-[#b9c2cc] max-w-3xl whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <ul class="mt-6 space-y-1.5">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <li class="text-sm"><span [style.color]="accent()">▸</span> {{ h }}</li>
                      }
                    </ul>
                  }
                </div>
              }

              <!-- Skills as a syntax-highlighted object literal -->
              @case ('skills') {
                <div>
                  <h2 class="cmt mb-4">// stack</h2>
                  <div class="rounded-xl border border-white/10 bg-white/[0.03] p-6 text-sm overflow-x-auto">
                    <p class="text-slate-500">const stack = {{ '{' }}</p>
                    @for (group of skillsCfg(section).groups; track group.id) {
                      <p class="pl-6">
                        <span [style.color]="accent()">{{ toKey(group.label) }}</span><span class="text-slate-500">: [</span>
                        <span class="text-[#b9c2cc]">{{ quoteList(group.items) }}</span><span class="text-slate-500">],</span>
                      </p>
                    }
                    <p class="text-slate-500">{{ '}' }};</p>
                  </div>
                </div>
              }

              <!-- Experience as a commit log -->
              @case ('experience') {
                <div>
                  <h2 class="cmt mb-6">// git log --author="{{ portfolio().displayName || portfolio().username }}"</h2>
                  <div class="relative pl-6 border-l border-white/10 space-y-8">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div class="relative">
                        <span class="absolute -left-[1.655rem] top-2 w-2.5 h-2.5 rounded-full ring-4 ring-[#0b0e14]"
                              [style.background]="accent()"></span>
                        <p class="text-xs text-slate-500">
                          commit · {{ item.startDate }} → {{ item.current ? 'HEAD' : item.endDate }}
                        </p>
                        <p class="mt-1 text-base font-bold text-white">{{ item.role }}</p>
                        <p class="text-sm" [style.color]="accent()">{{ item.company }}</p>
                        @if (item.bullets.length) {
                          <ul class="mt-3 space-y-1">
                            @for (b of item.bullets; track $index) {
                              <li class="text-sm leading-relaxed text-[#9aa5b1]">
                                <span class="text-[#28c840]">+</span> {{ b }}
                              </li>
                            }
                          </ul>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Repo cards -->
              @case ('projects') {
                <div>
                  <h2 class="cmt mb-6">// repositories</h2>
                  <div class="grid sm:grid-cols-2 gap-4">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article class="rounded-xl border border-white/10 bg-white/[0.03] p-5 transition-colors hover:border-white/25">
                        <div class="flex items-start justify-between gap-3">
                          <h3 class="text-sm font-bold text-white break-words">{{ item.title }}</h3>
                          @if (item.featured) {
                            <span class="shrink-0 text-[10px] px-2 py-0.5 rounded-full border border-white/15 text-slate-400">pinned</span>
                          }
                        </div>
                        @if (item.description) {
                          <p class="mt-2 text-sm leading-relaxed text-[#9aa5b1]">{{ item.description }}</p>
                        }
                        @if (item.tags.length) {
                          <div class="mt-4 flex items-center gap-3 flex-wrap text-xs text-slate-500">
                            <span class="flex items-center gap-1.5">
                              <span class="w-2.5 h-2.5 rounded-full" [style.background]="accent()"></span>
                              {{ item.tags[0] }}
                            </span>
                            @for (t of item.tags.slice(1); track t) { <span>{{ t }}</span> }
                          </div>
                        }
                        @if (item.url || item.githubUrl) {
                          <div class="mt-4 pt-3 border-t border-white/10 flex gap-4 text-sm">
                            @if (item.githubUrl) {
                              <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                                 class="font-semibold" [style.color]="accent()">clone →</a>
                            }
                            @if (item.url) {
                              <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                                 class="text-slate-400 hover:text-white transition-colors">demo</a>
                            }
                          </div>
                        }
                      </article>
                    }
                  </div>
                </div>
              }

              @case ('education') {
                <div>
                  <h2 class="cmt mb-4">// education</h2>
                  <div class="space-y-3 text-sm">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="flex items-baseline justify-between gap-6">
                        <p class="text-white">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}
                          <span class="text-slate-500">&#64; {{ item.institution }}</span></p>
                        <p class="text-xs text-slate-600 whitespace-nowrap">{{ item.startDate }}–{{ item.endDate }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('testimonials') {
                <div>
                  <h2 class="cmt mb-6">// references</h2>
                  <div class="space-y-4">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="rounded-xl border-l-2 bg-white/[0.03] pl-5 pr-5 py-4"
                              [style.border-left-color]="accent()">
                        <blockquote class="text-sm leading-relaxed text-[#b9c2cc]">{{ item.quote }}</blockquote>
                        <figcaption class="mt-3 text-xs text-slate-500">
                          — {{ item.author }}@if (item.role) {, {{ item.role }}}
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              @case ('contact') {
                <div class="rounded-xl border border-white/10 bg-white/[0.03] p-8 sm:p-12">
                  <p class="text-sm"><span [style.color]="accent()">$</span> ./contact.sh</p>
                  <h2 class="mt-3 text-2xl sm:text-3xl font-bold text-white">{{ contactHeading(section) }}</h2>
                  <div class="mt-7 flex flex-wrap gap-3">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="px-5 py-2.5 rounded-md text-sm font-semibold text-[#0b0e14]"
                         [style.background]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="px-5 py-2.5 rounded-md text-sm border border-white/15 text-[#b9c2cc]">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-slate-500 hover:text-white transition-colors">{{ l.label.toLowerCase() }}</a>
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
        <div class="mx-auto px-6 sm:px-10 py-8 text-xs text-slate-600" [class]="widthClass()">
          © {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .cmt { @apply text-xs tracking-wide text-slate-600; }
  `],
})
export class TerminalThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#34d399'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-4xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-12 pb-16 sm:pt-16 sm:pb-20' : 'py-12 sm:py-16';
  }

  /** `Languages & Frameworks` -> `languagesFrameworks`, for the object literal. */
  toKey(label: string): string {
    const parts = (label || 'skills').replace(/[^a-zA-Z0-9 ]/g, '').trim().split(/\s+/);
    return parts.map((w, i) => i === 0
      ? w.toLowerCase()
      : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
  }

  quoteList(items: { name: string }[]): string {
    return items.map(i => `'${i.name}'`).join(', ');
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Open to new work';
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
