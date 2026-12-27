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
 * Lumen — "editorial".
 *
 * A magazine, not a profile page: a masthead with an issue line, a drop-capped
 * opening paragraph, multi-column body copy, hairline gold rules, and work
 * presented as numbered features with full-bleed imagery. Keeps the
 * scroll-reveal that makes it one of the animated premium themes.
 */
@Component({
  selector: 'app-lumen-theme',
  standalone: true,
  imports: [ScrollRevealDirective, SiteNavComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div id="top" class="bg-[#fdfbf7] text-[#1a1715] min-h-full" [class]="fontClass()">

      <app-site-nav [portfolio]="portfolio()" tone="light" [widthClass]="widthClass()" />

      @for (section of sections(); track section.id; let i = $index) {
        <section [id]="section.id" [class]="sectionPad(section)">
          <div class="mx-auto px-6 sm:px-10" [class]="widthClass()">
            @switch (section.type) {

              <!-- Masthead with an issue line -->
              @case ('hero') {
                <div [appReveal]="0">
                  <div class="flex items-center gap-4 text-[11px] uppercase tracking-[0.3em] text-[#9a8f80]">
                    <span class="h-px flex-1" [style.background]="accent()"></span>
                    <span>Portfolio &middot; {{ year }}</span>
                    <span class="h-px flex-1" [style.background]="accent()"></span>
                  </div>

                  <h1 class="mt-10 font-georgia text-5xl sm:text-7xl lg:text-8xl leading-[0.95] tracking-[-0.02em] text-center">
                    {{ heroCfg(section).headline || 'Your name' }}
                  </h1>

                  @if (heroCfg(section).subheadline) {
                    <p class="mt-8 font-georgia italic text-xl sm:text-2xl text-center text-[#6b6054] max-w-2xl mx-auto leading-relaxed">
                      {{ heroCfg(section).subheadline }}
                    </p>
                  }

                  @if (heroCfg(section).photoUrl) {
                    <img [src]="resolveMediaUrl(heroCfg(section).photoUrl)" alt=""
                         class="mt-14 w-full aspect-[21/9] object-cover">
                  }

                  <div class="mt-10 flex flex-wrap items-center justify-center gap-x-9 gap-y-3">
                    @if (heroCfg(section).ctaLabel) {
                      <a [href]="normalizeUrl(heroCfg(section).ctaUrl)"
                         class="text-sm uppercase tracking-[0.2em] border-b-2 pb-1.5"
                         [style.color]="accent()" [style.border-color]="accent()">{{ heroCfg(section).ctaLabel }}</a>
                    }
                    @for (l of links(); track l.key) {
                      <a [href]="l.url" target="_blank" rel="noopener"
                         class="text-sm uppercase tracking-[0.2em] text-[#6b6054] hover:text-[#1a1715] transition-colors">{{ l.label }}</a>
                    }
                  </div>
                </div>
              }

              <!-- Drop cap, then multi-column body -->
              @case ('about') {
                <div [appReveal]="60">
                  <p class="deck">The Profile</p>
                  <div class="mt-8 lumen-body font-georgia text-lg leading-[1.9] text-[#3a3330] whitespace-pre-line"
                       [innerHTML]="aboutCfg(section).body"></div>
                  @if (aboutCfg(section).highlights.length) {
                    <div class="mt-12 border-t pt-8 grid sm:grid-cols-3 gap-8" [style.border-color]="accent() + '55'">
                      @for (h of aboutCfg(section).highlights; track h) {
                        <p class="font-georgia text-lg leading-snug">{{ h }}</p>
                      }
                    </div>
                  }
                </div>
              }

              @case ('skills') {
                <div [appReveal]="60">
                  <p class="deck">Disciplines</p>
                  <div class="mt-8 divide-y" [style.border-color]="accent() + '33'">
                    @for (group of skillsCfg(section).groups; track group.id) {
                      <div class="grid sm:grid-cols-[180px_minmax(0,1fr)] gap-x-8 gap-y-1 py-5 first:pt-0"
                           [style.border-color]="accent() + '33'">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-[#9a8f80] pt-1.5">{{ group.label }}</p>
                        <p class="font-georgia text-xl leading-relaxed">{{ joinNames(group.items) }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('experience') {
                <div [appReveal]="60">
                  <p class="deck">Record</p>
                  <div class="mt-10 space-y-11">
                    @for (item of experienceCfg(section).items; track $index) {
                      <div class="grid sm:grid-cols-[180px_minmax(0,1fr)] gap-x-8 gap-y-2"
                           [appReveal]="$index * 80">
                        <p class="text-[11px] uppercase tracking-[0.2em] text-[#9a8f80] pt-2">
                          {{ item.startDate }} — {{ item.current ? 'Present' : item.endDate }}
                        </p>
                        <div>
                          <p class="font-georgia text-2xl leading-tight">{{ item.role }}</p>
                          <p class="mt-0.5 text-sm uppercase tracking-[0.16em]" [style.color]="accent()">{{ item.company }}</p>
                          @if (item.bullets.length) {
                            <ul class="mt-4 space-y-2">
                              @for (b of item.bullets; track $index) {
                                <li class="font-georgia text-base leading-[1.85] text-[#4a423d]">{{ b }}</li>
                              }
                            </ul>
                          }
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Numbered features with full-bleed imagery -->
              @case ('projects') {
                <div>
                  <p class="deck" [appReveal]="0">Features</p>
                  <div class="mt-12 space-y-20">
                    @for (item of projectsCfg(section).items; track $index) {
                      <article [appReveal]="$index * 90">
                        <div class="flex items-baseline gap-5 border-b pb-4" [style.border-color]="accent() + '55'">
                          <span class="font-georgia text-5xl leading-none" [style.color]="accent() + '66'">{{ pad($index + 1) }}</span>
                          <h3 class="font-georgia text-3xl sm:text-4xl leading-tight">{{ item.title }}</h3>
                        </div>
                        @if (item.imageUrl) {
                          <img [src]="resolveMediaUrl(item.imageUrl)" alt=""
                               class="mt-8 w-full aspect-[16/8] object-cover">
                        }
                        @if (item.description) {
                          <p class="mt-7 font-georgia text-lg leading-[1.9] text-[#3a3330] max-w-3xl">{{ item.description }}</p>
                        }
                        <div class="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
                          @if (item.tags.length) {
                            <p class="text-[11px] uppercase tracking-[0.2em] text-[#9a8f80]">{{ item.tags.join(' · ') }}</p>
                          }
                          @if (item.url) {
                            <a [href]="normalizeUrl(item.url)" target="_blank" rel="noopener"
                               class="text-sm uppercase tracking-[0.2em] border-b pb-1"
                               [style.color]="accent()" [style.border-color]="accent()">Read the case</a>
                          }
                          @if (item.githubUrl) {
                            <a [href]="normalizeUrl(item.githubUrl)" target="_blank" rel="noopener"
                               class="text-sm uppercase tracking-[0.2em] text-[#9a8f80] hover:text-[#1a1715] transition-colors">Source</a>
                          }
                        </div>
                      </article>
                    }
                  </div>
                </div>
              }

              @case ('education') {
                <div [appReveal]="60">
                  <p class="deck">Education</p>
                  <div class="mt-8 space-y-5">
                    @for (item of educationCfg(section).items; track $index) {
                      <div class="flex items-baseline justify-between gap-6">
                        <div>
                          <p class="font-georgia text-xl">{{ item.degree }}{{ item.field ? ', ' + item.field : '' }}</p>
                          <p class="text-sm text-[#6b6054]">{{ item.institution }}</p>
                        </div>
                        <p class="text-[11px] uppercase tracking-[0.2em] text-[#9a8f80] whitespace-nowrap">{{ item.startDate }} — {{ item.endDate }}</p>
                      </div>
                    }
                  </div>
                </div>
              }

              @case ('testimonials') {
                <div [appReveal]="60">
                  <p class="deck">In Their Words</p>
                  <div class="mt-10 space-y-14">
                    @for (item of testimonialsCfg(section).items; track $index) {
                      <figure class="max-w-3xl mx-auto text-center" [appReveal]="$index * 90">
                        <blockquote class="font-georgia text-2xl sm:text-3xl italic leading-[1.5] text-[#2a2522]">
                          &ldquo;{{ item.quote }}&rdquo;
                        </blockquote>
                        <figcaption class="mt-6 text-[11px] uppercase tracking-[0.25em] text-[#9a8f80]">
                          {{ item.author }}@if (item.role) { &middot; {{ item.role }}}
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              @case ('contact') {
                <div class="text-center py-6" [appReveal]="60">
                  <div class="h-px w-24 mx-auto" [style.background]="accent()"></div>
                  <h2 class="mt-10 font-georgia text-4xl sm:text-5xl leading-tight">{{ contactHeading(section) }}</h2>
                  <div class="mt-9 flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
                    @if (contactCfg(section).showEmail && portfolio().email) {
                      <a [href]="normalizeUrl(portfolio().email)"
                         class="font-georgia text-xl border-b-2 pb-1.5"
                         [style.color]="accent()" [style.border-color]="accent()">{{ portfolio().email }}</a>
                    }
                    @if (contactCfg(section).showPhone && portfolio().phone) {
                      <a [href]="normalizeUrl(portfolio().phone)"
                         class="font-georgia text-xl text-[#6b6054]">{{ portfolio().phone }}</a>
                    }
                  </div>
                  @if (contactCfg(section).showSocial && links().length) {
                    <div class="mt-8 flex flex-wrap justify-center gap-x-9 gap-y-2">
                      @for (l of links(); track l.key) {
                        <a [href]="l.url" target="_blank" rel="noopener"
                           class="text-[11px] uppercase tracking-[0.25em] text-[#9a8f80] hover:text-[#1a1715] transition-colors">{{ l.label }}</a>
                      }
                    </div>
                  }
                  <div class="mt-12 h-px w-24 mx-auto" [style.background]="accent()"></div>
                </div>
              }
            }
          </div>
        </section>
      }

      <footer class="border-t border-[#e4dcd0]">
        <div class="mx-auto px-6 sm:px-10 py-9 text-center text-[11px] uppercase tracking-[0.25em] text-[#9a8f80]" [class]="widthClass()">
          &copy; {{ year }} {{ portfolio().displayName || portfolio().username }}
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .deck {
      @apply text-[11px] uppercase tracking-[0.3em] text-[#9a8f80] text-center;
    }
    /* Magazine body: two columns on wide screens, with a drop cap on the first
       paragraph. Guarded so a single short paragraph does not get orphaned. */
    .lumen-body {
      column-gap: 3rem;
    }
    @media (min-width: 1024px) {
      .lumen-body { column-count: 2; }
    }
    .lumen-body::first-letter {
      float: left;
      font-size: 3.6em;
      line-height: 0.82;
      padding: 0.08em 0.12em 0 0;
      font-weight: 600;
    }
  `],
})
export class LumenThemeComponent {
  portfolio = input.required<PortfolioData>();
  editable = input(false);

  readonly year = new Date().getFullYear();

  sections(): PortfolioSection[] { return visibleSections(this.portfolio()); }
  accent(): string { return this.portfolio().theme.accentColor || '#a1762f'; }
  fontClass(): string { return FONT_CLASS[this.portfolio().theme.fontFamily] ?? 'font-sans'; }
  widthClass(): string { return this.portfolio().theme.layoutWidth === 'narrow' ? 'max-w-3xl' : 'max-w-5xl'; }

  sectionPad(s: PortfolioSection): string {
    return s.type === 'hero' ? 'pt-14 pb-20 sm:pt-20 sm:pb-24' : 'py-14 sm:py-20';
  }

  contactHeading(s: PortfolioSection): string {
    return this.contactCfg(s).ctaLabel?.trim() || 'Start a conversation';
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
