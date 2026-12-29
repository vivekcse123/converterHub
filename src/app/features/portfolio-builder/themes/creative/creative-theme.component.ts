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
 * Template 2 — Creative Portfolio (free).
 *
 * Identity: an editorial magazine. Headings are oversized and set in a tight,
 * negatively-tracked display size that breaks out of the content column; every
 * section is stamped with a two-digit index; the project gallery is image-first
 * and alternates its asymmetry left/right down the page. Where Minimal uses a
 * label rail and hairlines, this uses scale and full-bleed imagery — the two
 * cannot be mistaken for each other at a glance, which is the point.
 *
 * Intended for designers, freelancers and creative professionals.
 */
@Component({
  selector: 'app-creative-theme',
  standalone: true,
  imports: [ImageFallbackDirective, 
    ThemeTokensDirective,
    PortfolioAnchorDirective, SiteNavComponent, SiteFooterComponent,
    PortfolioContactFormComponent, ScrollRevealDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="cr-root" data-pf-root [appThemeTokens]="portfolio().theme" id="top"
         [attr.data-pf-nav-hidden]="portfolio().theme.navStyle === 'hidden' ? '' : null">

      @if (portfolio().theme.navStyle !== 'hidden') {
        <app-site-nav [portfolio]="portfolio()"
                      [variant]="portfolio().theme.navStyle === 'solid' ? 'solid' : portfolio().theme.navStyle === 'minimal' ? 'rule' : 'centered'"
                      [ctaLabel]="'Get in touch'"
                      [ctaHref]="contactHref()" />
      }

      @for (section of sections(); track section.id; let i = $index) {
        <section [id]="section.id"
                 class="cr-section"
                 [style.padding-block]="pad(section)"
                 [style.background]="bg(section)">
          <div class="cr-wrap">
            @switch (section.type) {

              <!-- ── Hero: oversized stacked display type ─────────────── -->
              @case ('hero') {
                <div class="cr-hero" [class.cr-hero-split]="heroSplit()">
                  <div class="cr-hero-main">
                    @if (c.hero(section).availability) {
                      <p class="cr-badge">{{ c.hero(section).availability }}</p>
                    }
                    <h1 class="cr-display">{{ c.hero(section).headline || portfolio().username }}</h1>
                    @if (c.hero(section).subheadline) {
                      <p class="cr-hero-sub">{{ c.hero(section).subheadline }}</p>
                    }
                    <div class="cr-actions">
                      @if (c.hero(section).ctaLabel && hasUrl(c.hero(section).ctaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).ctaUrl)" class="cr-btn">
                          {{ c.hero(section).ctaLabel }}<span aria-hidden="true">↗</span>
                        </a>
                      }
                      @if (c.hero(section).secondaryCtaLabel && hasUrl(c.hero(section).secondaryCtaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).secondaryCtaUrl)" class="cr-btn-line">{{ c.hero(section).secondaryCtaLabel }}</a>
                      }
                    </div>
                  </div>

                  @if (heroSplit() && heroImage(section)) {
                    <figure class="cr-hero-art">
                      <img [src]="resolveMediaUrl(heroImage(section))"
                           [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                           width="520" height="620" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                    </figure>
                  } @else if (heroSplit()) {
                    <figure class="cr-hero-art cr-hero-art-empty" aria-hidden="true">
                      <span>{{ initials(c.hero(section).headline || portfolio().username) }}</span>
                    </figure>
                  }
                </div>

                @if (!heroSplit() && heroImage(section)) {
                  <figure class="cr-hero-band">
                    <img [src]="resolveMediaUrl(heroImage(section))"
                         [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                         width="1200" height="620" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                  </figure>
                }

                @if (links().length) {
                  <div class="cr-social">
                    @for (l of links(); track l.key) {
                      <a [href]="l.url" target="_blank" rel="noopener me">{{ l.label }}</a>
                    }
                  </div>
                }
              }

              <!-- ── About ────────────────────────────────────────────── -->
              @case ('about') {
                <header class="cr-head" [appReveal]="0">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'About') }}</h2>
                </header>
                <div class="cr-about">
                  @if (c.about(section).body) {
                    <div class="cr-prose">{{ c.about(section).body }}</div>
                  }
                  @if (c.about(section).imageUrl) {
                    <figure class="cr-about-art">
                      <img [src]="resolveMediaUrl(c.about(section).imageUrl)" alt="" width="440" height="520" loading="lazy" pfImg="cover">
                    </figure>
                  }
                </div>
                @if (c.about(section).highlights.length) {
                  <ul class="cr-marks">
                    @for (h of c.about(section).highlights; track hi; let hi = $index) {
                      <li [appReveal]="hi * 60"><span aria-hidden="true">{{ num(hi) }}</span>{{ h }}</li>
                    }
                  </ul>
                }
              }

              <!-- ── Skills: oversized word cloud, not chips ──────────── -->
              @case ('skills') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Expertise') }}</h2>
                </header>
                <div class="cr-expertise">
                  @for (g of c.skills(section).groups; track g.id) {
                    @if (g.items.length) {
                      <div class="cr-expertise-group" [appReveal]="0">
                        <p class="cr-kicker">{{ g.label }}</p>
                        <p class="cr-expertise-words">
                          @for (item of g.items; track $index) { <span>{{ item.name }}</span> }
                        </p>
                      </div>
                    }
                  }
                </div>
              }

              <!-- ── Projects: alternating image-led gallery ──────────── -->
              @case ('projects') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Selected Work') }}</h2>
                </header>
                <div class="cr-gallery">
                  @for (p of c.projects(section).items; track pi; let pi = $index) {
                    <article class="cr-work" [class.cr-work-flip]="pi % 2 === 1" [appReveal]="0">
                      <a class="cr-work-art"
                         [pfAnchor]="normalizeUrl(p.url || p.githubUrl)"
                         [attr.target]="p.url || p.githubUrl ? '_blank' : null"
                         [attr.tabindex]="p.url || p.githubUrl ? null : -1"
                         rel="noopener">
                        @if (p.imageUrl) {
                          <img [src]="resolveMediaUrl(p.imageUrl)" [alt]="p.title + ' — project image'" loading="lazy" width="760" height="520" pfImg="cover">
                        } @else {
                          <span class="cr-work-art-empty" aria-hidden="true">{{ pad2(pi) }}</span>
                        }
                      </a>
                      <div class="cr-work-text">
                        <p class="cr-work-index" aria-hidden="true">{{ pad2(pi) }}</p>
                        <h3 class="cr-h3">{{ p.title }}</h3>
                        @if (p.role || p.year) {
                          <p class="cr-kicker cr-work-meta">{{ p.role }}@if (p.role && p.year) {<span> — </span>}{{ p.year }}</p>
                        }
                        @if (p.description) { <p class="cr-body">{{ p.description }}</p> }
                        @if (p.outcome) { <p class="cr-outcome">{{ p.outcome }}</p> }
                        @if (p.tags.length) {
                          <p class="cr-tags">
                            @for (t of p.tags; track $index) { <span>{{ t }}</span> }
                          </p>
                        }
                        <p class="cr-work-links">
                          @if (p.url) { <a [href]="normalizeUrl(p.url)" target="_blank" rel="noopener">View project<span aria-hidden="true">↗</span></a> }
                          @if (p.githubUrl) { <a [href]="normalizeUrl(p.githubUrl)" target="_blank" rel="noopener">Source<span aria-hidden="true">↗</span></a> }
                        </p>
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Services: large numbered rows ────────────────────── -->
              @case ('services') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Services') }}</h2>
                </header>
                <div class="cr-services">
                  @for (s of c.services(section).items; track si; let si = $index) {
                    <article class="cr-service" [appReveal]="si * 70">
                      <p class="cr-service-no" aria-hidden="true">{{ pad2(si) }}</p>
                      <div>
                        <h3 class="cr-h3">{{ s.title }}</h3>
                        @if (s.description) { <p class="cr-body">{{ s.description }}</p> }
                        @if (s.bullets.length) {
                          <ul class="cr-list">
                            @for (b of s.bullets; track $index) { <li>{{ b }}</li> }
                          </ul>
                        }
                      </div>
                      @if (s.priceFrom) { <p class="cr-price">{{ s.priceFrom }}</p> }
                    </article>
                  }
                </div>
              }

              <!-- ── Experience ───────────────────────────────────────── -->
              @case ('experience') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Experience') }}</h2>
                </header>
                <div class="cr-cv">
                  @for (item of c.experience(section).items; track item.id) {
                    <article class="cr-cv-row" [appReveal]="0">
                      <p class="cr-cv-when">{{ dateRange(item.startDate, item.endDate, item.current) }}</p>
                      <div>
                        <h3 class="cr-h3">{{ item.role }}</h3>
                        <p class="cr-kicker">{{ item.company }}@if (item.location) {<span> — {{ item.location }}</span>}</p>
                        @if (item.bullets.length) {
                          <ul class="cr-list">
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
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Education') }}</h2>
                </header>
                <div class="cr-cv">
                  @for (e of c.education(section).items; track $index) {
                    <article class="cr-cv-row">
                      <p class="cr-cv-when">{{ dateRange(e.startDate, e.endDate, false) }}</p>
                      <div>
                        <h3 class="cr-h3">{{ e.degree }}@if (e.field) {<span>, {{ e.field }}</span>}</h3>
                        <p class="cr-kicker">{{ e.institution }}@if (e.grade) {<span> — {{ e.grade }}</span>}</p>
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Achievements ─────────────────────────────────────── -->
              @case ('achievements') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Recognition') }}</h2>
                </header>
                <div class="cr-grid">
                  @for (a of c.achievements(section).items; track ai; let ai = $index) {
                    <article class="cr-card" [appReveal]="ai * 60">
                      @if (a.date) { <p class="cr-kicker">{{ a.date }}</p> }
                      <h3 class="cr-h3">{{ a.title }}</h3>
                      @if (a.issuer) { <p class="cr-card-sub">{{ a.issuer }}</p> }
                      @if (a.description) { <p class="cr-body">{{ a.description }}</p> }
                    </article>
                  }
                </div>
              }

              <!-- ── Certifications ───────────────────────────────────── -->
              @case ('certifications') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Certifications') }}</h2>
                </header>
                <div class="cr-grid">
                  @for (cert of c.certifications(section).items; track $index) {
                    <article class="cr-card">
                      <h3 class="cr-h3">{{ cert.name }}</h3>
                      <p class="cr-card-sub">{{ cert.issuer }}@if (cert.issueDate) {<span> — {{ cert.issueDate }}</span>}</p>
                      @if (cert.credentialUrl) {
                        <p class="cr-work-links"><a [href]="normalizeUrl(cert.credentialUrl)" target="_blank" rel="noopener">Verify<span aria-hidden="true">↗</span></a></p>
                      }
                    </article>
                  }
                </div>
              }

              <!-- ── Testimonials: big pull quotes ────────────────────── -->
              @case ('testimonials') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Kind Words') }}</h2>
                </header>
                <div class="cr-quotes">
                  @for (t of c.testimonials(section).items; track ti; let ti = $index) {
                    <figure class="cr-quote" [appReveal]="ti * 80">
                      <blockquote>{{ t.quote }}</blockquote>
                      <figcaption>
                        @if (t.avatarUrl) { <img [src]="resolveMediaUrl(t.avatarUrl)" [alt]="t.author" width="44" height="44" loading="lazy" pfImg="avatar" [pfImgName]="t.author"> }
                        <span><strong>{{ t.author }}</strong>@if (t.role) { <em>{{ t.role }}</em> }</span>
                      </figcaption>
                    </figure>
                  }
                </div>
              }

              <!-- ── Blog ─────────────────────────────────────────────── -->
              @case ('blog') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Journal') }}</h2>
                </header>
                <div class="cr-grid">
                  @for (post of c.blog(section).items; track $index) {
                    <a class="cr-card cr-card-link" [pfAnchor]="normalizeUrl(post.url)" target="_blank" rel="noopener">
                      @if (post.coverUrl) {
                        <img class="cr-post-cover" [src]="resolveMediaUrl(post.coverUrl)" [alt]="post.title" width="420" height="240" loading="lazy" pfImg="cover">
                      }
                      @if (post.date) { <p class="cr-kicker">{{ post.date }}</p> }
                      <h3 class="cr-h3">{{ post.title }}</h3>
                      @if (post.excerpt) { <p class="cr-body">{{ post.excerpt }}</p> }
                    </a>
                  }
                </div>
              }

              <!-- ── Resume ───────────────────────────────────────────── -->
              @case ('resume') {
                <div class="cr-resume">
                  <div>
                    <h2 class="cr-h2">{{ heading(section, 'Resume') }}</h2>
                    @if (c.resume(section).description) { <p class="cr-body">{{ c.resume(section).description }}</p> }
                  </div>
                  <a class="cr-btn" [href]="resumeHref(section)" target="_blank" rel="noopener">
                    {{ c.resume(section).buttonLabel || 'Download CV' }}<span aria-hidden="true">↓</span>
                  </a>
                </div>
              }

              <!-- ── Custom ───────────────────────────────────────────── -->
              @case ('custom') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'More') }}</h2>
                </header>
                @if (c.custom(section).body) { <div class="cr-prose">{{ c.custom(section).body }}</div> }
                @if (c.custom(section).items.length) {
                  <div class="cr-grid" [class.cr-stats]="c.custom(section).layout === 'stats'">
                    @for (item of c.custom(section).items; track $index) {
                      <div class="cr-card">
                        <h3 class="cr-h3">{{ item.title }}</h3>
                        @if (item.description) { <p class="cr-body">{{ item.description }}</p> }
                      </div>
                    }
                  </div>
                }
              }

              <!-- ── Social ───────────────────────────────────────────── -->
              @case ('social') {
                <header class="cr-head">
                  <span class="cr-num">{{ num(i) }}</span>
                  <h2 class="cr-h2">{{ heading(section, 'Elsewhere') }}</h2>
                </header>
                <div class="cr-elsewhere">
                  @for (l of links(); track l.key) {
                    <a [href]="l.url" target="_blank" rel="noopener me">
                      <span>{{ l.label }}</span><span aria-hidden="true">↗</span>
                    </a>
                  }
                </div>
              }

              <!-- ── Contact ──────────────────────────────────────────── -->
              @case ('contact') {
                <div id="contact">
                  <header class="cr-head">
                    <span class="cr-num">{{ num(i) }}</span>
                    <h2 class="cr-h2">{{ heading(section, 'Let\\'s talk') }}</h2>
                  </header>
                  <div class="cr-contact">
                    <div class="cr-contact-aside">
                      @if (c.contact(section).intro) { <p class="cr-body">{{ c.contact(section).intro }}</p> }
                      <div class="cr-contact-lines">
                        @if (c.contact(section).showEmail && portfolio().email) {
                          <a [href]="'mailto:' + portfolio().email" class="cr-contact-big">{{ portfolio().email }}</a>
                        }
                        @if (c.contact(section).showPhone && portfolio().phone) {
                          <a [href]="normalizeUrl(portfolio().phone)" class="cr-contact-line">{{ portfolio().phone }}</a>
                        }
                        @if (c.contact(section).showLocation && portfolio().location) {
                          <p class="cr-contact-line">{{ portfolio().location }}</p>
                        }
                        @if (wa(section)) {
                          <a [href]="wa(section)" target="_blank" rel="noopener" class="cr-contact-line">WhatsApp<span aria-hidden="true">↗</span></a>
                        }
                      </div>
                    </div>
                    @if (c.contact(section).showForm) {
                      <app-portfolio-contact-form
                        [username]="portfolio().username"
                        [live]="live()"
                        [ctaLabel]="c.contact(section).ctaLabel || 'Send message'" />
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
    .cr-root section[id] { scroll-margin-top: 5rem; }
    .cr-root[data-pf-nav-hidden] section[id] { scroll-margin-top: 0; }

    /* An anchor whose destination is empty renders with no href at all (see
       PortfolioAnchorDirective) — make sure it also stops *looking* clickable. */
    .cr-root a:not([href]) { cursor: default; }

    .cr-root {
      background: var(--pf-bg);
      color: var(--pf-text);
      font-family: var(--pf-font-body);
      font-size: var(--pf-body);
      line-height: 1.6;
      min-height: 100%;
      overflow-x: hidden;
    }
    .cr-wrap { max-width: var(--pf-max-w); margin-inline: auto; padding-inline: 1.25rem; }
    @media (min-width: 640px) { .cr-wrap { padding-inline: 2.5rem; } }

    /* ── Hero ── */
    .cr-hero { display: grid; gap: 2.5rem; align-items: end; }
    @media (min-width: 900px) {
      .cr-hero.cr-hero-split { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 4rem; }
    }
    .cr-badge {
      display: inline-block; margin-bottom: 1.5rem;
      font-size: .74rem; font-weight: 800; letter-spacing: .14em; text-transform: uppercase;
      padding: .4rem .85rem; border-radius: var(--pf-radius-pill);
      background: var(--pf-accent); color: var(--pf-accent-on);
    }
    .cr-display {
      font-family: var(--pf-font-head);
      font-size: clamp(2.6rem, 1rem + 9vw, 7rem);
      font-weight: 800;
      letter-spacing: -0.045em;
      line-height: .92;
      color: var(--pf-heading);
      text-wrap: balance;
      overflow-wrap: break-word;
      hyphens: auto;
    }
    .cr-hero-sub {
      margin-top: 1.75rem; max-width: 40ch;
      font-size: clamp(1.05rem, .9rem + .7vw, 1.4rem);
      line-height: 1.45; color: var(--pf-muted);
    }
    .cr-hero-art { margin: 0; }
    .cr-hero-art img {
      width: 100%; aspect-ratio: 4 / 5; object-fit: cover; display: block;
      border-radius: var(--pf-radius-lg);
    }
    .cr-hero-art-empty {
      aspect-ratio: 4 / 5; display: grid; place-items: center;
      background: var(--pf-accent-soft); border-radius: var(--pf-radius-lg);
    }
    .cr-hero-art-empty span {
      font-family: var(--pf-font-head); font-weight: 800; letter-spacing: -.04em;
      font-size: clamp(3rem, 10vw, 6rem); color: var(--pf-accent);
    }
    .cr-hero-band { margin: 3rem 0 0; }
    .cr-hero-band img {
      width: 100%; aspect-ratio: 21 / 9; object-fit: cover; display: block;
      border-radius: var(--pf-radius-lg);
    }

    .cr-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 2.25rem; }
    .cr-btn {
      display: inline-flex; align-items: center; gap: .5rem;
      padding: .9rem 1.6rem; font-size: .95rem; font-weight: 700;
      border-radius: var(--pf-radius-pill);
      background: var(--pf-btn-bg); color: var(--pf-btn-fg);
      border: 1px solid var(--pf-btn-border);
      transition: transform .18s ease, opacity .18s ease;
    }
    .cr-btn:hover { transform: translateY(-2px); opacity: .92; }
    .cr-btn-line {
      display: inline-flex; align-items: center;
      padding: .9rem 1.6rem; font-size: .95rem; font-weight: 700;
      border-radius: var(--pf-radius-pill);
      border: 1.5px solid var(--pf-heading); color: var(--pf-heading);
      transition: all .18s ease;
    }
    .cr-btn-line:hover { background: var(--pf-heading); color: var(--pf-bg); }

    .cr-social { display: flex; flex-wrap: wrap; gap: 1.5rem; margin-top: 2.5rem; }
    .cr-social a {
      font-size: .8rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase;
      color: var(--pf-muted); border-bottom: 2px solid transparent; padding-bottom: 2px;
      transition: all .15s ease;
    }
    .cr-social a:hover { color: var(--pf-heading); border-bottom-color: var(--pf-accent); }

    /* ── Section headers: index stamp + oversized heading ── */
    .cr-head {
      display: flex; align-items: baseline; gap: 1rem;
      margin-bottom: clamp(2rem, 4vw, 3.25rem);
      border-top: 2px solid var(--pf-heading); padding-top: 1.1rem;
    }
    .cr-num {
      font-size: .78rem; font-weight: 800; letter-spacing: .1em;
      color: var(--pf-accent); font-variant-numeric: tabular-nums; flex-shrink: 0;
    }
    .cr-h2 {
      font-family: var(--pf-font-head);
      font-size: clamp(1.8rem, 1rem + 3.4vw, 3.4rem);
      font-weight: 800; letter-spacing: -.035em; line-height: 1;
      color: var(--pf-heading); text-wrap: balance;
    }
    .cr-h3 {
      font-family: var(--pf-font-head);
      font-size: clamp(1.15rem, .95rem + .8vw, 1.6rem);
      font-weight: 700; letter-spacing: -.02em; line-height: 1.2;
      color: var(--pf-heading);
    }
    .cr-kicker {
      font-size: .74rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
      color: var(--pf-accent); margin-top: .5rem;
    }
    .cr-body { margin-top: .7rem; font-size: .98rem; line-height: 1.65; color: var(--pf-muted); max-width: 60ch; }
    .cr-prose { white-space: pre-line; font-size: clamp(1.05rem, .95rem + .5vw, 1.3rem); line-height: 1.6; color: var(--pf-text); max-width: 54ch; }

    /* ── About ── */
    .cr-about { display: grid; gap: 2.5rem; }
    @media (min-width: 900px) { .cr-about { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 4rem; align-items: start; } }
    .cr-about-art { margin: 0; }
    .cr-about-art img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; border-radius: var(--pf-radius-lg); display: block; }
    .cr-marks {
      margin-top: 3rem; display: grid; gap: 0;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    }
    .cr-marks li {
      padding: 1.4rem 1.25rem 1.4rem 0; border-top: 1px solid var(--pf-border);
      font-size: 1rem; font-weight: 600; color: var(--pf-heading);
    }
    .cr-marks li span {
      display: block; font-size: .72rem; font-weight: 800; letter-spacing: .12em;
      color: var(--pf-accent); margin-bottom: .5rem;
    }

    /* ── Expertise ── */
    .cr-expertise { display: grid; gap: 2.5rem; }
    .cr-expertise-group .cr-kicker { margin-top: 0; margin-bottom: .75rem; }
    .cr-expertise-words {
      font-family: var(--pf-font-head);
      font-size: clamp(1.2rem, .9rem + 1.6vw, 2.1rem);
      font-weight: 700; letter-spacing: -.025em; line-height: 1.3; color: var(--pf-heading);
    }
    .cr-expertise-words span::after { content: ','; color: var(--pf-accent); }
    .cr-expertise-words span:last-child::after { content: '.'; }
    .cr-expertise-words span { margin-right: .5rem; }

    /* ── Gallery ── */
    .cr-gallery { display: grid; gap: clamp(3rem, 6vw, 5.5rem); }
    .cr-work { display: grid; gap: 1.75rem; align-items: center; }
    @media (min-width: 880px) {
      .cr-work { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 3.5rem; }
      .cr-work-flip .cr-work-art { order: 2; }
      .cr-work-flip .cr-work-text { order: 1; }
    }
    .cr-work-art {
      display: block; overflow: hidden; border-radius: var(--pf-radius-lg);
      background: var(--pf-surface); position: relative;
    }
    .cr-work-art img { width: 100%; aspect-ratio: 16 / 11; object-fit: cover; display: block; transition: transform .6s cubic-bezier(.2,.8,.2,1); }
    .cr-work-art:hover img { transform: scale(1.05); }
    .cr-work-art-empty {
      display: grid; place-items: center; aspect-ratio: 16 / 11;
      font-family: var(--pf-font-head); font-size: clamp(3rem, 9vw, 5.5rem); font-weight: 800;
      color: var(--pf-accent); background: var(--pf-accent-soft);
    }
    .cr-work-text { min-width: 0; }
    .cr-work-index {
      font-size: .76rem; font-weight: 800; letter-spacing: .14em;
      color: var(--pf-accent); margin-bottom: .6rem;
    }
    .cr-work-meta { margin-top: .45rem; }
    .cr-outcome {
      margin-top: .9rem; font-size: .92rem; font-weight: 700; color: var(--pf-heading);
      border-left: 3px solid var(--pf-accent); padding-left: .75rem;
    }
    .cr-tags { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: .4rem; }
    .cr-tags span {
      font-size: .74rem; font-weight: 700; letter-spacing: .05em; text-transform: uppercase;
      padding: .3rem .7rem; border-radius: var(--pf-radius-pill);
      background: var(--pf-accent-soft); color: var(--pf-accent);
    }
    .cr-work-links { margin-top: 1.4rem; display: flex; flex-wrap: wrap; gap: 1.5rem; }
    .cr-work-links a {
      display: inline-flex; align-items: center; gap: .4rem; min-height: 24px;
      font-size: .86rem; font-weight: 700; color: var(--pf-heading);
      border-bottom: 2px solid var(--pf-accent); padding-bottom: 2px;
      transition: gap .15s ease;
    }
    .cr-work-links a:hover { gap: .7rem; }

    /* ── Services ── */
    .cr-services { display: grid; }
    .cr-service {
      display: grid; gap: 1rem; padding-block: 2rem;
      border-top: 1px solid var(--pf-border); align-items: start;
    }
    @media (min-width: 760px) { .cr-service { grid-template-columns: 64px minmax(0, 1fr) auto; gap: 2rem; } }
    .cr-service-no {
      font-family: var(--pf-font-head); font-size: 1.6rem; font-weight: 800;
      color: var(--pf-accent); letter-spacing: -.04em; line-height: 1;
    }
    .cr-price {
      font-family: var(--pf-font-head); font-size: 1.15rem; font-weight: 700;
      color: var(--pf-heading); white-space: nowrap;
    }
    .cr-list { margin-top: .9rem; display: grid; gap: .45rem; }
    .cr-list li { font-size: .93rem; color: var(--pf-muted); padding-left: 1.1rem; position: relative; }
    .cr-list li::before { content: '→'; position: absolute; left: 0; color: var(--pf-accent); font-size: .85em; }

    /* ── CV rows ── */
    .cr-cv { display: grid; }
    .cr-cv-row { display: grid; gap: .75rem; padding-block: 1.9rem; border-top: 1px solid var(--pf-border); }
    @media (min-width: 760px) { .cr-cv-row { grid-template-columns: 190px minmax(0, 1fr); gap: 2.5rem; } }
    .cr-cv-when {
      font-size: .78rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase;
      color: var(--pf-muted); padding-top: .35rem;
    }
    .cr-cv-row .cr-kicker { margin-top: .4rem; }

    /* ── Cards / grid ── */
    .cr-grid { display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    .cr-card {
      padding: 1.6rem; border-radius: var(--pf-radius-lg);
      background: var(--pf-surface); border: 1px solid var(--pf-border);
    }
    .cr-card .cr-kicker { margin-top: 0; margin-bottom: .5rem; }
    .cr-card-sub { margin-top: .4rem; font-size: .88rem; color: var(--pf-muted); }
    .cr-card-link { transition: transform .2s ease; display: block; }
    .cr-card-link:hover { transform: translateY(-3px); }
    .cr-post-cover { width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: var(--pf-radius); margin-bottom: 1rem; display: block; }
    .cr-stats .cr-h3 { font-size: clamp(1.8rem, 1.2rem + 2.4vw, 2.8rem); color: var(--pf-accent); }

    /* ── Quotes ── */
    .cr-quotes { display: grid; gap: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
    .cr-quote {
      margin: 0; padding: clamp(1.5rem, 3vw, 2.5rem);
      border-radius: var(--pf-radius-lg); background: var(--pf-accent-soft);
      border: 1px solid var(--pf-accent-line);
    }
    .cr-quote blockquote {
      font-family: var(--pf-font-head);
      font-size: clamp(1.05rem, .95rem + .6vw, 1.35rem);
      font-weight: 600; line-height: 1.45; letter-spacing: -.015em; color: var(--pf-heading);
    }
    .cr-quote blockquote::before { content: '“'; color: var(--pf-accent); }
    .cr-quote blockquote::after { content: '”'; color: var(--pf-accent); }
    .cr-quote figcaption { margin-top: 1.4rem; display: flex; align-items: center; gap: .75rem; }
    .cr-quote figcaption img { width: 42px; height: 42px; border-radius: 999px; object-fit: cover; }
    .cr-quote figcaption strong { display: block; font-size: .92rem; font-weight: 700; color: var(--pf-heading); }
    .cr-quote figcaption em { display: block; font-size: .82rem; font-style: normal; color: var(--pf-muted); }

    /* ── Resume band ── */
    .cr-resume {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
      gap: 1.75rem; padding: clamp(1.75rem, 4vw, 3rem);
      border-radius: var(--pf-radius-lg); background: var(--pf-surface);
      border: 1px solid var(--pf-border);
    }

    /* ── Elsewhere ── */
    .cr-elsewhere { display: grid; }
    .cr-elsewhere a {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding-block: 1.1rem; border-top: 1px solid var(--pf-border);
      font-family: var(--pf-font-head);
      font-size: clamp(1.1rem, .9rem + .9vw, 1.6rem); font-weight: 700;
      letter-spacing: -.02em; color: var(--pf-heading);
      transition: color .15s ease, padding-left .2s ease;
    }
    .cr-elsewhere a:hover { color: var(--pf-accent); padding-left: .6rem; }

    /* ── Contact ── */
    .cr-contact { display: grid; gap: 2.5rem; }
    @media (min-width: 900px) { .cr-contact { grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 4rem; align-items: start; } }
    .cr-contact-lines { margin-top: 1.75rem; display: grid; gap: .75rem; }
    .cr-contact-big {
      font-family: var(--pf-font-head);
      font-size: clamp(1.2rem, .9rem + 1.4vw, 2rem); font-weight: 700;
      letter-spacing: -.03em; color: var(--pf-heading); word-break: break-word;
      border-bottom: 2px solid var(--pf-accent); padding-bottom: 3px; display: inline-block;
      justify-self: start;
    }
    .cr-contact-line {
      font-size: 1rem; color: var(--pf-muted);
      display: inline-flex; align-items: center; gap: .35rem;
    }
    a.cr-contact-line:hover { color: var(--pf-accent); }
  `],
})
export class CreativeThemeComponent {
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
  /** Creative's default is the full-bleed band; `split` puts the portrait beside the name. */
  readonly heroSplit = computed(() => this.portfolio().theme.heroLayout === 'split');

  pad(section: PortfolioSection): string { return blockPadding(section.style?.padding); }
  bg(section: PortfolioSection): string | null { return blockBackground(section.style?.background); }

  /** Section index stamp — "01", "02"… Hero is index 0 and carries no stamp,
   *  so the count starts at the first section after it. */
  num(index: number): string { return String(index).padStart(2, '0'); }
  pad2(index: number): string { return String(index + 1).padStart(2, '0'); }

  heroImage(section: PortfolioSection): string {
    const h = cfg.hero(section);
    return h.coverUrl || h.photoUrl || '';
  }

  wa(section: PortfolioSection): string { return whatsappLink(cfg.contact(section).whatsapp); }

  resumeHref(section: PortfolioSection): string {
    const r = cfg.resume(section);
    return r.fileUrl ? resolveMediaUrl(r.fileUrl) : `/r/${r.resumeId}`;
  }
}
