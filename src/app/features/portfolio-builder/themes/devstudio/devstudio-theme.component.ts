import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { PortfolioData, PortfolioSection, resolveMediaUrl } from '../../models/portfolio.model';
import { ThemeTokensDirective } from '../shared/theme-tokens.directive';
import { ImageFallbackDirective } from '../shared/image-fallback.directive';
import { PortfolioAnchorDirective } from '../shared/portfolio-anchor.directive';
import { SiteNavComponent } from '../shared/site-nav.component';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { PortfolioContactFormComponent } from '../shared/contact-form.component';
import { ScrollRevealDirective } from '../shared/scroll-reveal.directive';
import {
  cfg, formatDateRange, headingFor, initials, normalizeUrl, hasUrl, publishedSections,
  socialLinks, whatsappLink, contactAnchor,
} from '../shared/theme-helpers';
import { blockBackground, blockPadding } from '../shared/design-tokens';

/**
 * Template 4 — Developer Studio (premium).
 *
 * Identity: an engineering surface. Section labels are monospaced and prefixed
 * like source comments, content sits inside explicit bordered cells on a faint
 * grid, and the hero is a window chrome with a shell prompt. It leans
 * terminal-adjacent without being a novelty — the type ramp and spacing are the
 * same disciplined ones the other templates use, only the framing is technical.
 *
 * Intended for software engineers and technical professionals.
 */
@Component({
  selector: 'app-devstudio-theme',
  standalone: true,
  imports: [ImageFallbackDirective, 
    ThemeTokensDirective,
    PortfolioAnchorDirective, SiteNavComponent, SiteFooterComponent,
    PortfolioContactFormComponent, ScrollRevealDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="dv-root" data-pf-root [appThemeTokens]="portfolio().theme" id="top"
         [attr.data-pf-nav-hidden]="portfolio().theme.navStyle === 'hidden' ? '' : null">
      <div class="dv-grid-bg" aria-hidden="true"></div>

      @if (portfolio().theme.navStyle !== 'hidden') {
        <app-site-nav [portfolio]="portfolio()"
                      [variant]="portfolio().theme.navStyle === 'solid' ? 'solid' : portfolio().theme.navStyle === 'centered' ? 'centered' : 'rule'"
                      [ctaLabel]="'Contact'"
                      [ctaHref]="contactHref()" />
      }

      @for (section of sections(); track section.id) {
        <section [id]="section.id"
                 class="dv-section"
                 [style.padding-block]="pad(section)"
                 [style.background]="bg(section)">
          <div class="dv-wrap">
            @switch (section.type) {

              <!-- ── Hero: window chrome + shell prompt ───────────────── -->
              @case ('hero') {
                <div class="dv-hero" [class.dv-hero-stack]="!heroSplit()">
                  <div class="dv-hero-text">
                    @if (c.hero(section).availability) {
                      <p class="dv-status"><span class="dv-status-dot"></span>{{ c.hero(section).availability }}</p>
                    }
                    <p class="dv-prompt" aria-hidden="true"><span>~</span> whoami</p>
                    <h1 class="dv-name">{{ c.hero(section).headline || portfolio().username }}</h1>
                    @if (c.hero(section).subheadline) {
                      <p class="dv-role">{{ c.hero(section).subheadline }}</p>
                    }
                    @if (c.hero(section).locationLabel || portfolio().location) {
                      <p class="dv-meta-line">{{ c.hero(section).locationLabel || portfolio().location }}</p>
                    }
                    <div class="dv-actions">
                      @if (c.hero(section).ctaLabel && hasUrl(c.hero(section).ctaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).ctaUrl)" class="dv-btn">{{ c.hero(section).ctaLabel }}</a>
                      }
                      @if (c.hero(section).secondaryCtaLabel && hasUrl(c.hero(section).secondaryCtaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).secondaryCtaUrl)" class="dv-btn-ghost">{{ c.hero(section).secondaryCtaLabel }}</a>
                      }
                    </div>
                    @if (links().length) {
                      <div class="dv-social">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                          </a>
                        }
                      </div>
                    }
                  </div>

                  @if (heroSplit()) {
                    <div class="dv-window">
                      <div class="dv-window-bar" aria-hidden="true">
                        <span></span><span></span><span></span>
                        <p class="dv-window-title">profile.json</p>
                      </div>
                      <div class="dv-window-body">
                        @if (c.hero(section).photoUrl) {
                          <img [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                               [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                               width="140" height="140" loading="eager" class="dv-avatar" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                        } @else {
                          <div class="dv-avatar dv-avatar-empty" aria-hidden="true">{{ initials(c.hero(section).headline || portfolio().username) }}</div>
                        }
                        <pre class="dv-json"><code>{{ profileJson() }}</code></pre>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- ── About ────────────────────────────────────────────── -->
              @case ('about') {
                <h2 class="dv-label">// {{ heading(section, 'about') }}</h2>
                <div class="dv-about">
                  @if (c.about(section).body) { <div class="dv-prose">{{ c.about(section).body }}</div> }
                  @if (c.about(section).highlights.length) {
                    <ul class="dv-facts">
                      @for (h of c.about(section).highlights; track $index) {
                        <li><span aria-hidden="true">▹</span>{{ h }}</li>
                      }
                    </ul>
                  }
                </div>
              }

              <!-- ── Skills: stack matrix ────────────────────────────── -->
              @case ('skills') {
                <h2 class="dv-label">// {{ heading(section, 'stack') }}</h2>
                <div class="dv-stack">
                  @for (g of c.skills(section).groups; track g.id) {
                    @if (g.items.length) {
                      <div class="dv-stack-cell" [appReveal]="0">
                        <p class="dv-stack-name">{{ g.label }}</p>
                        <div class="dv-chips">
                          @for (item of g.items; track $index) {
                            <span class="dv-chip" [class.dv-chip-strong]="item.level === 'expert'">{{ item.name }}</span>
                          }
                        </div>
                      </div>
                    }
                  }
                </div>
              }

              <!-- ── Projects: repo cards ─────────────────────────────── -->
              @case ('projects') {
                <h2 class="dv-label">// {{ heading(section, 'projects') }}</h2>
                <div class="dv-repos">
                  @for (p of c.projects(section).items; track pi; let pi = $index) {
                    <article class="dv-repo" [class.dv-repo-featured]="p.featured" [appReveal]="pi * 60">
                      @if (p.imageUrl) {
                        <a class="dv-repo-shot" [pfAnchor]="normalizeUrl(p.url || p.githubUrl)"
                           [attr.target]="p.url || p.githubUrl ? '_blank' : null"
                           [attr.tabindex]="p.url || p.githubUrl ? null : -1" rel="noopener">
                          <img [src]="resolveMediaUrl(p.imageUrl)" [alt]="p.title + ' — project screenshot'" loading="lazy" width="560" height="315" pfImg="cover">
                        </a>
                      }
                      <div class="dv-repo-body">
                        <div class="dv-repo-head">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true" class="dv-repo-icon"><path d="M4 4.5A2.5 2.5 0 016.5 2H20v17H6.5A2.5 2.5 0 004 21.5zM4 17.5A2.5 2.5 0 016.5 15H20"/></svg>
                          <h3 class="dv-repo-title">{{ p.title }}</h3>
                          @if (p.featured) { <span class="dv-pin">pinned</span> }
                        </div>
                        @if (p.description) { <p class="dv-repo-desc">{{ p.description }}</p> }
                        @if (p.outcome) { <p class="dv-outcome">{{ p.outcome }}</p> }
                        <div class="dv-repo-foot">
                          @if (p.tags.length) {
                            <p class="dv-langs">
                              @for (t of p.tags; track $index) { <span><i aria-hidden="true"></i>{{ t }}</span> }
                            </p>
                          }
                          @if (p.year) { <span class="dv-repo-year">{{ p.year }}</span> }
                        </div>
                        @if (p.url || p.githubUrl) {
                          <p class="dv-repo-links">
                            @if (p.githubUrl) { <a [href]="normalizeUrl(p.githubUrl)" target="_blank" rel="noopener">source</a> }
                            @if (p.url) { <a [href]="normalizeUrl(p.url)" target="_blank" rel="noopener">live</a> }
                          </p>
                        }
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Experience: log entries ─────────────────────────── -->
              @case ('experience') {
                <h2 class="dv-label">// {{ heading(section, 'experience') }}</h2>
                <div class="dv-log">
                  @for (item of c.experience(section).items; track item.id) {
                    <article class="dv-log-row">
                      <p class="dv-log-when">{{ dateRange(item.startDate, item.endDate, item.current) }}</p>
                      <div class="dv-log-body">
                        <h3 class="dv-h3">{{ item.role }}</h3>
                        <p class="dv-org">&#64;{{ item.company }}@if (item.location) {<span class="dv-sep">·</span>{{ item.location }}}</p>
                        @if (item.bullets.length) {
                          <ul class="dv-points">
                            @for (b of item.bullets; track $index) { <li>{{ b }}</li> }
                          </ul>
                        }
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Education ────────────────────────────────────────── -->
              @case ('education') {
                <h2 class="dv-label">// {{ heading(section, 'education') }}</h2>
                <div class="dv-cells">
                  @for (e of c.education(section).items; track $index) {
                    <div class="dv-cell">
                      <p class="dv-cell-when">{{ dateRange(e.startDate, e.endDate, false) }}</p>
                      <h3 class="dv-h3">{{ e.degree }}@if (e.field) {<span>, {{ e.field }}</span>}</h3>
                      <p class="dv-org">{{ e.institution }}@if (e.grade) {<span class="dv-sep">·</span>{{ e.grade }}}</p>
                    </div>
                  }
                </div>
              }

              <!-- ── Achievements ─────────────────────────────────────── -->
              @case ('achievements') {
                <h2 class="dv-label">// {{ heading(section, 'achievements') }}</h2>
                <div class="dv-cells">
                  @for (a of c.achievements(section).items; track $index) {
                    <div class="dv-cell">
                      @if (a.date) { <p class="dv-cell-when">{{ a.date }}</p> }
                      <h3 class="dv-h3">{{ a.title }}</h3>
                      @if (a.issuer) { <p class="dv-org">{{ a.issuer }}</p> }
                      @if (a.description) { <p class="dv-repo-desc">{{ a.description }}</p> }
                    </div>
                  }
                </div>
              }

              <!-- ── Certifications ───────────────────────────────────── -->
              @case ('certifications') {
                <h2 class="dv-label">// {{ heading(section, 'certifications') }}</h2>
                <div class="dv-cells">
                  @for (cert of c.certifications(section).items; track $index) {
                    <div class="dv-cell">
                      @if (cert.issueDate) { <p class="dv-cell-when">{{ cert.issueDate }}</p> }
                      <h3 class="dv-h3">{{ cert.name }}</h3>
                      <p class="dv-org">{{ cert.issuer }}</p>
                      @if (cert.credentialId) { <p class="dv-cred">id: {{ cert.credentialId }}</p> }
                      @if (cert.credentialUrl) {
                        <p class="dv-repo-links"><a [href]="normalizeUrl(cert.credentialUrl)" target="_blank" rel="noopener">verify</a></p>
                      }
                    </div>
                  }
                </div>
              }

              <!-- ── Services ─────────────────────────────────────────── -->
              @case ('services') {
                <h2 class="dv-label">// {{ heading(section, 'services') }}</h2>
                <div class="dv-cells">
                  @for (s of c.services(section).items; track $index) {
                    <div class="dv-cell">
                      <h3 class="dv-h3">{{ s.title }}</h3>
                      @if (s.description) { <p class="dv-repo-desc">{{ s.description }}</p> }
                      @if (s.bullets.length) {
                        <ul class="dv-points">
                          @for (b of s.bullets; track $index) { <li>{{ b }}</li> }
                        </ul>
                      }
                      @if (s.priceFrom) { <p class="dv-price">{{ s.priceFrom }}</p> }
                    </div>
                  }
                </div>
              }

              <!-- ── Testimonials ─────────────────────────────────────── -->
              @case ('testimonials') {
                <h2 class="dv-label">// {{ heading(section, 'references') }}</h2>
                <div class="dv-cells">
                  @for (t of c.testimonials(section).items; track $index) {
                    <figure class="dv-cell dv-ref">
                      <blockquote>{{ t.quote }}</blockquote>
                      <figcaption>
                        @if (t.avatarUrl) { <img [src]="resolveMediaUrl(t.avatarUrl)" [alt]="t.author" width="34" height="34" loading="lazy" pfImg="avatar" [pfImgName]="t.author"> }
                        <span><strong>{{ t.author }}</strong>@if (t.role) { <em>{{ t.role }}</em> }</span>
                      </figcaption>
                    </figure>
                  }
                </div>
              }

              <!-- ── Resume ───────────────────────────────────────────── -->
              @case ('resume') {
                <h2 class="dv-label">// {{ heading(section, 'resume') }}</h2>
                <div class="dv-cell dv-resume">
                  <div>
                    @if (c.resume(section).description) { <p class="dv-repo-desc">{{ c.resume(section).description }}</p> }
                  </div>
                  <a class="dv-btn" [href]="resumeHref(section)" target="_blank" rel="noopener">
                    {{ c.resume(section).buttonLabel || 'Download CV' }}
                  </a>
                </div>
              }

              <!-- ── Blog ─────────────────────────────────────────────── -->
              @case ('blog') {
                <h2 class="dv-label">// {{ heading(section, 'writing') }}</h2>
                <div class="dv-cells">
                  @for (post of c.blog(section).items; track $index) {
                    <a class="dv-cell dv-cell-link" [pfAnchor]="normalizeUrl(post.url)" target="_blank" rel="noopener">
                      @if (post.date) { <p class="dv-cell-when">{{ post.date }}</p> }
                      <h3 class="dv-h3">{{ post.title }}</h3>
                      @if (post.excerpt) { <p class="dv-repo-desc">{{ post.excerpt }}</p> }
                    </a>
                  }
                </div>
              }

              <!-- ── Custom ───────────────────────────────────────────── -->
              @case ('custom') {
                <h2 class="dv-label">// {{ heading(section, 'notes') }}</h2>
                @if (c.custom(section).body) { <div class="dv-prose">{{ c.custom(section).body }}</div> }
                @if (c.custom(section).items.length) {
                  <div class="dv-cells" [class.dv-stats]="c.custom(section).layout === 'stats'">
                    @for (item of c.custom(section).items; track $index) {
                      <div class="dv-cell">
                        <h3 class="dv-h3">{{ item.title }}</h3>
                        @if (item.description) { <p class="dv-repo-desc">{{ item.description }}</p> }
                      </div>
                    }
                  </div>
                }
              }

              <!-- ── Social ───────────────────────────────────────────── -->
              @case ('social') {
                <h2 class="dv-label">// {{ heading(section, 'links') }}</h2>
                <div class="dv-links-grid">
                  @for (l of links(); track l.key) {
                    <a [href]="l.url" target="_blank" rel="noopener me">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                      <span>{{ l.label }}</span>
                      <span class="dv-arrow" aria-hidden="true">↗</span>
                    </a>
                  }
                </div>
              }

              <!-- ── Contact ──────────────────────────────────────────── -->
              @case ('contact') {
                <div id="contact">
                  <h2 class="dv-label">// {{ heading(section, 'contact') }}</h2>
                  @if (c.contact(section).intro) { <p class="dv-prose dv-prose-sm">{{ c.contact(section).intro }}</p> }
                  <div class="dv-contact">
                    <div class="dv-cell dv-contact-card">
                      @if (c.contact(section).showEmail && portfolio().email) {
                        <p class="dv-kv"><span>email</span><a [href]="'mailto:' + portfolio().email">{{ portfolio().email }}</a></p>
                      }
                      @if (c.contact(section).showPhone && portfolio().phone) {
                        <p class="dv-kv"><span>phone</span><a [href]="normalizeUrl(portfolio().phone)">{{ portfolio().phone }}</a></p>
                      }
                      @if (c.contact(section).showLocation && portfolio().location) {
                        <p class="dv-kv"><span>location</span><em>{{ portfolio().location }}</em></p>
                      }
                      @if (wa(section)) {
                        <p class="dv-kv"><span>whatsapp</span><a [href]="wa(section)" target="_blank" rel="noopener">message</a></p>
                      }
                    </div>
                    @if (c.contact(section).showForm) {
                      <div class="dv-cell dv-form">
                        <app-portfolio-contact-form
                          [username]="portfolio().username"
                          [live]="live()"
                          [ctaLabel]="c.contact(section).ctaLabel || 'Send message'" />
                      </div>
                    }
                  </div>
                </div>
              }
            }
          </div>
        </section>
      }

      <app-site-footer [portfolio]="portfolio()" />
    </div>
  `,
  styles: [`
    /* Anchor landing offset. The sticky nav is 64px, so a section scrolled
       to by a native fragment jump (a deep link such as /p/alex#sec-projects,
       handled by Angular's anchorScrolling on load) would otherwise sit under
       it. PortfolioAnchorDirective measures the nav for in-page clicks; this
       covers the load-time path. Zeroed when the nav isn't rendered. */
    .dv-root section[id] { scroll-margin-top: 5rem; }
    .dv-root[data-pf-nav-hidden] section[id] { scroll-margin-top: 0; }

    /* An anchor whose destination is empty renders with no href at all (see
       PortfolioAnchorDirective) — make sure it also stops *looking* clickable. */
    .dv-root a:not([href]) { cursor: default; }

    .dv-root {
      position: relative;
      background: var(--pf-bg);
      color: var(--pf-text);
      font-family: var(--pf-font-body);
      font-size: var(--pf-body);
      line-height: 1.65;
      min-height: 100%;
      overflow-x: hidden;
    }
    /* Faint engineering grid — the only ambient texture, and it never scrolls
       under text because everything above it is opaque or bordered. */
    .dv-grid-bg {
      position: absolute; inset: 0; pointer-events: none; z-index: 0;
      background-image:
        linear-gradient(to right, var(--pf-border) 1px, transparent 1px),
        linear-gradient(to bottom, var(--pf-border) 1px, transparent 1px);
      background-size: 56px 56px;
      opacity: .4;
      mask-image: linear-gradient(to bottom, rgba(0,0,0,.9), transparent 70%);
      -webkit-mask-image: linear-gradient(to bottom, rgba(0,0,0,.9), transparent 70%);
    }
    .dv-section { position: relative; z-index: 1; }
    .dv-wrap { max-width: var(--pf-max-w); margin-inline: auto; padding-inline: 1.25rem; }
    @media (min-width: 640px) { .dv-wrap { padding-inline: 2rem; } }

    /* ── Mono section labels ── */
    /* These are the section headings and they are h2 elements, not paragraphs.
       This template was the only one of the five emitting none, so a published
       Developer Studio portfolio had a lone h1 and no heading outline beneath
       it — nothing for a screen reader to navigate by. The class carries the
       full appearance, so the element change is semantic only. The zero top
       margin is set explicitly rather than relying on Tailwind preflight to
       zero the user-agent heading margin.
       (No backticks in this comment: it sits inside a styles template literal.) */
    .dv-label {
      font-family: var(--pf-font-body);
      font-size: .8rem; font-weight: 600; letter-spacing: .02em;
      color: var(--pf-accent); margin-top: 0; margin-bottom: 1.5rem;
      font-feature-settings: 'calt' 0;
    }

    /* ── Hero ── */
    .dv-hero { display: grid; gap: 2.5rem; align-items: center; }
    @media (min-width: 940px) {
      .dv-hero { grid-template-columns: minmax(0, 1fr) minmax(0, .95fr); gap: 3.5rem; }
      .dv-hero.dv-hero-stack { grid-template-columns: minmax(0, 1fr); }
    }
    .dv-status {
      display: inline-flex; align-items: center; gap: .5rem;
      font-size: .78rem; font-weight: 600; color: var(--pf-accent);
      padding: .3rem .75rem; border: 1px solid var(--pf-accent-line);
      border-radius: var(--pf-radius-pill); margin-bottom: 1.25rem;
    }
    .dv-status-dot { width: 6px; height: 6px; border-radius: 999px; background: currentColor; }
    .dv-prompt {
      font-size: .85rem; color: var(--pf-muted); margin-bottom: .6rem;
    }
    .dv-prompt span { color: var(--pf-accent); margin-right: .5rem; }
    .dv-name {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h1); font-weight: 700;
      letter-spacing: -.035em; line-height: 1.02;
      color: var(--pf-heading); text-wrap: balance;
    }
    .dv-role { margin-top: 1.1rem; font-size: var(--pf-lead); color: var(--pf-muted); max-width: 44ch; line-height: 1.55; }
    .dv-meta-line { margin-top: .75rem; font-size: .85rem; color: var(--pf-muted); }

    .dv-actions { display: flex; flex-wrap: wrap; gap: .7rem; margin-top: 2rem; }
    .dv-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .7rem 1.35rem; font-size: .88rem; font-weight: 600;
      border-radius: var(--pf-radius-sm);
      background: var(--pf-btn-bg); color: var(--pf-btn-fg);
      border: 1px solid var(--pf-btn-border);
      transition: opacity .15s ease;
    }
    .dv-btn:hover { opacity: .88; }
    .dv-btn-ghost {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .7rem 1.35rem; font-size: .88rem; font-weight: 600;
      border-radius: var(--pf-radius-sm);
      border: 1px solid var(--pf-border); color: var(--pf-heading);
      transition: all .15s ease;
    }
    .dv-btn-ghost:hover { border-color: var(--pf-accent); color: var(--pf-accent); }

    .dv-social { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1.75rem; }
    .dv-social a {
      width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius-sm);
      color: var(--pf-muted); transition: all .15s ease;
    }
    .dv-social svg { width: 17px; height: 17px; }
    .dv-social a:hover { color: var(--pf-accent); border-color: var(--pf-accent); }

    /* ── Window chrome ── */
    .dv-window {
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius);
      background: var(--pf-surface); overflow: hidden; box-shadow: var(--pf-shadow);
    }
    .dv-window-bar {
      display: flex; align-items: center; gap: .4rem;
      padding: .7rem .9rem; border-bottom: 1px solid var(--pf-border);
      background: var(--pf-surface-2);
    }
    .dv-window-bar > span { width: 10px; height: 10px; border-radius: 999px; background: var(--pf-border); }
    .dv-window-title { margin-left: auto; font-size: .74rem; color: var(--pf-muted); }
    .dv-window-body { padding: 1.5rem; display: flex; gap: 1.25rem; align-items: flex-start; flex-wrap: wrap; }
    .dv-avatar {
      width: 96px; height: 96px; object-fit: cover; flex-shrink: 0;
      border-radius: var(--pf-radius-sm); border: 1px solid var(--pf-border);
    }
    .dv-avatar-empty {
      display: grid; place-items: center; background: var(--pf-accent-soft);
      color: var(--pf-accent); font-size: 1.9rem; font-weight: 700;
    }
    .dv-json {
      flex: 1; min-width: 180px; margin: 0; font-size: .78rem; line-height: 1.75;
      color: var(--pf-muted); white-space: pre-wrap; word-break: break-word;
    }

    /* ── Text ── */
    .dv-prose { white-space: pre-line; font-size: var(--pf-lead); line-height: 1.7; color: var(--pf-text); max-width: 66ch; }
    .dv-prose-sm { font-size: var(--pf-body); margin-bottom: 1.75rem; }
    .dv-h3 { font-family: var(--pf-font-head); font-size: var(--pf-h3); font-weight: 600; color: var(--pf-heading); line-height: 1.3; letter-spacing: -.015em; }
    .dv-org { margin-top: .25rem; font-size: .88rem; color: var(--pf-accent); }
    .dv-sep { padding-inline: .45rem; opacity: .5; color: var(--pf-muted); }
    .dv-repo-desc { margin-top: .6rem; font-size: .92rem; color: var(--pf-muted); line-height: 1.65; }

    .dv-about { display: grid; gap: 2rem; }
    @media (min-width: 880px) { .dv-about { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 3rem; align-items: start; } }
    .dv-facts { display: grid; gap: .6rem; }
    .dv-facts li { font-size: .9rem; color: var(--pf-heading); display: flex; gap: .6rem; }
    .dv-facts li span { color: var(--pf-accent); flex-shrink: 0; }

    /* ── Cells: the bordered box system ── */
    .dv-cells { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(265px, 1fr)); }
    .dv-cell {
      padding: 1.4rem; border: 1px solid var(--pf-border);
      border-radius: var(--pf-radius); background: var(--pf-surface);
    }
    .dv-cell-link { display: block; transition: border-color .15s ease; }
    .dv-cell-link:hover { border-color: var(--pf-accent); }
    .dv-cell-when { font-size: .74rem; color: var(--pf-muted); margin-bottom: .5rem; font-variant-numeric: tabular-nums; }
    .dv-cred { margin-top: .5rem; font-size: .76rem; color: var(--pf-muted); word-break: break-all; }
    .dv-price { margin-top: .9rem; font-size: .85rem; font-weight: 700; color: var(--pf-accent); }
    .dv-stats .dv-h3 { font-size: clamp(1.7rem, 1.2rem + 2vw, 2.4rem); color: var(--pf-accent); letter-spacing: -.03em; }

    /* ── Stack matrix ── */
    .dv-stack { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
    .dv-stack-cell { padding: 1.3rem; border: 1px solid var(--pf-border); border-radius: var(--pf-radius); background: var(--pf-surface); }
    .dv-stack-name { font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--pf-muted); margin-bottom: .9rem; }
    .dv-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
    .dv-chip {
      font-size: .78rem; padding: .28rem .6rem; border-radius: var(--pf-radius-sm);
      border: 1px solid var(--pf-border); color: var(--pf-text); background: var(--pf-bg);
    }
    .dv-chip-strong { border-color: var(--pf-accent-line); color: var(--pf-accent); background: var(--pf-accent-soft); }

    /* ── Repo cards ── */
    .dv-repos { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
    .dv-repo {
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius);
      background: var(--pf-surface); overflow: hidden; display: flex; flex-direction: column;
      transition: border-color .18s ease, transform .18s ease;
    }
    .dv-repo:hover { border-color: var(--pf-accent-line); transform: translateY(-2px); }
    .dv-repo-featured { border-color: var(--pf-accent-line); }
    .dv-repo-shot { display: block; border-bottom: 1px solid var(--pf-border); }
    .dv-repo-shot img { width: 100%; aspect-ratio: 16 / 9; object-fit: cover; display: block; }
    .dv-repo-body { padding: 1.3rem; display: flex; flex-direction: column; flex: 1; }
    .dv-repo-head { display: flex; align-items: center; gap: .55rem; flex-wrap: wrap; }
    .dv-repo-icon { width: 16px; height: 16px; color: var(--pf-muted); flex-shrink: 0; }
    .dv-repo-title { font-family: var(--pf-font-head); font-size: 1.02rem; font-weight: 600; color: var(--pf-accent); min-width: 0; word-break: break-word; }
    .dv-pin {
      font-size: .66rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
      padding: .14rem .45rem; border-radius: var(--pf-radius-pill);
      border: 1px solid var(--pf-accent-line); color: var(--pf-accent);
    }
    .dv-outcome { margin-top: .7rem; font-size: .84rem; font-weight: 600; color: var(--pf-heading); }
    .dv-repo-foot { margin-top: auto; padding-top: 1rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
    .dv-langs { display: flex; flex-wrap: wrap; gap: .85rem; }
    .dv-langs span { display: inline-flex; align-items: center; gap: .35rem; font-size: .76rem; color: var(--pf-muted); }
    .dv-langs i { width: 8px; height: 8px; border-radius: 999px; background: var(--pf-accent); display: inline-block; }
    .dv-repo-year { font-size: .74rem; color: var(--pf-muted); font-variant-numeric: tabular-nums; }
    .dv-repo-links { margin-top: .9rem; display: flex; gap: 1rem; }
    .dv-repo-links a {
      display: inline-flex; align-items: center; min-height: 24px;
      font-size: .8rem; font-weight: 600; color: var(--pf-heading);
      border-bottom: 1px solid var(--pf-accent-line); padding-bottom: 1px;
    }
    .dv-repo-links a:hover { color: var(--pf-accent); }

    /* ── Log ── */
    .dv-log { display: grid; }
    .dv-log-row { display: grid; gap: .6rem; padding-block: 1.6rem; border-top: 1px solid var(--pf-border); }
    .dv-log-row:first-child { border-top: none; padding-top: 0; }
    @media (min-width: 760px) { .dv-log-row { grid-template-columns: 200px minmax(0, 1fr); gap: 2rem; } }
    .dv-log-when { font-size: .78rem; color: var(--pf-muted); padding-top: .3rem; font-variant-numeric: tabular-nums; }
    .dv-points { margin-top: .9rem; display: grid; gap: .5rem; }
    .dv-points li { font-size: .92rem; color: var(--pf-text); padding-left: 1.2rem; position: relative; line-height: 1.6; }
    .dv-points li::before { content: '▹'; position: absolute; left: 0; color: var(--pf-accent); font-size: .8em; top: .22em; }

    /* ── References ── */
    .dv-ref blockquote { font-size: .95rem; line-height: 1.65; color: var(--pf-text); }
    .dv-ref blockquote::before { content: '"'; color: var(--pf-accent); }
    .dv-ref blockquote::after { content: '"'; color: var(--pf-accent); }
    .dv-ref figcaption { margin-top: 1.1rem; display: flex; align-items: center; gap: .6rem; }
    .dv-ref figcaption img { width: 32px; height: 32px; border-radius: var(--pf-radius-sm); object-fit: cover; }
    .dv-ref figcaption strong { display: block; font-size: .85rem; font-weight: 600; color: var(--pf-heading); }
    .dv-ref figcaption em { display: block; font-size: .76rem; font-style: normal; color: var(--pf-muted); }

    /* ── Resume ── */
    .dv-resume { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.25rem; }

    /* ── Links grid ── */
    .dv-links-grid { display: grid; gap: .6rem; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
    .dv-links-grid a {
      display: flex; align-items: center; gap: .65rem;
      padding: .85rem 1rem; border: 1px solid var(--pf-border);
      border-radius: var(--pf-radius); background: var(--pf-surface);
      font-size: .88rem; font-weight: 600; color: var(--pf-heading);
      transition: all .15s ease;
    }
    .dv-links-grid svg { width: 17px; height: 17px; color: var(--pf-accent); flex-shrink: 0; }
    .dv-arrow { margin-left: auto; color: var(--pf-muted); }
    .dv-links-grid a:hover { border-color: var(--pf-accent); }

    /* ── Contact ── */
    .dv-contact { display: grid; gap: 1rem; }
    @media (min-width: 900px) { .dv-contact { grid-template-columns: minmax(0, .8fr) minmax(0, 1.25fr); } }
    .dv-contact-card { align-self: start; }
    .dv-kv { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: .75rem; padding-block: .6rem; font-size: .88rem; align-items: baseline; }
    .dv-kv + .dv-kv { border-top: 1px solid var(--pf-border); }
    .dv-kv > span { font-size: .76rem; color: var(--pf-muted); }
    .dv-kv a {
      display: inline-flex; align-items: center; min-height: 24px;
      color: var(--pf-accent); word-break: break-word;
    }
    .dv-kv a:hover { border-bottom: 1px solid currentColor; }
    .dv-kv em { font-style: normal; color: var(--pf-heading); }
  `],
})
export class DevstudioThemeComponent {
  readonly portfolio = input.required<PortfolioData>();
  readonly live = input(false);

  readonly c = cfg;
  readonly normalizeUrl = normalizeUrl;
  readonly hasUrl = hasUrl;
  readonly resolveMediaUrl = resolveMediaUrl;
  readonly initials = initials;
  readonly heading = headingFor;
  readonly dateRange = formatDateRange;

  readonly sections = computed(() => publishedSections(this.portfolio()));
  readonly links = computed(() => socialLinks(this.portfolio()));
  /** Empty when there is no live contact section, which hides the nav CTA. */
  readonly contactHref = computed(() => contactAnchor(this.portfolio()));
  readonly heroSplit = computed(() => this.portfolio().theme.heroLayout !== 'stacked');

  /**
   * The hero window's contents, assembled from the portfolio's own fields.
   * Only keys with real values are emitted — an empty profile shows a short
   * object rather than a block of `null`s pretending to be data.
   */
  readonly profileJson = computed(() => {
    const p = this.portfolio();
    const hero = p.sections.find(s => s.type === 'hero');
    const h = hero ? cfg.hero(hero) : undefined;
    const skills = p.sections.find(s => s.type === 'skills' && s.enabled);
    const stack = skills
      ? cfg.skills(skills).groups.flatMap(g => g.items.map(i => i.name)).slice(0, 4)
      : [];

    const entries: [string, string][] = [];
    if (h?.headline) entries.push(['name', `"${h.headline}"`]);
    if (h?.subheadline) entries.push(['role', `"${truncate(h.subheadline, 42)}"`]);
    if (h?.locationLabel || p.location) entries.push(['location', `"${h?.locationLabel || p.location}"`]);
    if (stack.length) entries.push(['stack', `[${stack.map(s => `"${s}"`).join(', ')}]`]);
    if (h?.availability) entries.push(['available', 'true']);
    if (!entries.length) entries.push(['name', `"${p.username || 'your-name'}"`]);

    const body = entries.map(([k, v]) => `  "${k}": ${v}`).join(',\n');
    return `{\n${body}\n}`;
  });

  pad(section: PortfolioSection): string { return blockPadding(section.style?.padding); }
  bg(section: PortfolioSection): string | null { return blockBackground(section.style?.background); }

  wa(section: PortfolioSection): string { return whatsappLink(cfg.contact(section).whatsapp); }

  resumeHref(section: PortfolioSection): string {
    const r = cfg.resume(section);
    return r.fileUrl ? resolveMediaUrl(r.fileUrl) : `/r/${r.resumeId}`;
  }
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
