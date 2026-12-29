import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { PortfolioData, PortfolioSection, resolveMediaUrl } from '../../models/portfolio.model';
import { ThemeTokensDirective } from '../shared/theme-tokens.directive';
import { ImageFallbackDirective } from '../shared/image-fallback.directive';
import { PortfolioAnchorDirective } from '../shared/portfolio-anchor.directive';
import { SiteNavComponent } from '../shared/site-nav.component';
import { SiteFooterComponent } from '../shared/site-footer.component';
import { PortfolioContactFormComponent } from '../shared/contact-form.component';
import {
  cfg, formatDateRange, headingFor, initials, normalizeUrl, hasUrl, publishedSections,
  socialLinks, whatsappLink,
} from '../shared/theme-helpers';
import { blockBackground, blockPadding } from '../shared/design-tokens';

/**
 * Template 1 — Professional Minimal (free).
 *
 * Identity: an editorial document-as-website. Every section is a two-column
 * spread — a small uppercase label in a fixed left rail, content in the right —
 * separated by hairline rules. There are no cards and no shadows anywhere:
 * hierarchy comes entirely from type size, weight and whitespace. That rail is
 * what makes it read as a designed site rather than a centred resume, and it's
 * also what makes it unmistakably not Creative or Executive.
 *
 * Intended for developers, engineers and job seekers.
 */
@Component({
  selector: 'app-minimal-theme',
  standalone: true,
  imports: [ImageFallbackDirective, ThemeTokensDirective, PortfolioAnchorDirective, SiteNavComponent, SiteFooterComponent, PortfolioContactFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="mn-root" data-pf-root [appThemeTokens]="portfolio().theme" id="top"
         [attr.data-pf-nav-hidden]="portfolio().theme.navStyle === 'hidden' ? '' : null">

      @if (portfolio().theme.navStyle !== 'hidden') {
        <app-site-nav [portfolio]="portfolio()"
                      [variant]="portfolio().theme.navStyle === 'centered' ? 'centered' : portfolio().theme.navStyle === 'solid' ? 'solid' : 'rule'" />
      }

      @for (section of sections(); track section.id) {
        <section [id]="section.id"
                 class="mn-section"
                 [class.mn-tinted]="!!bg(section)"
                 [style.padding-block]="pad(section)"
                 [style.background]="bg(section)">
          <div class="mn-wrap">
            @switch (section.type) {

              <!-- ── Hero ─────────────────────────────────────────────── -->
              @case ('hero') {
                <div class="mn-hero" [class.mn-hero-centered]="heroCentered()" [class.mn-hero-stacked]="heroStacked()">
                  <div class="mn-hero-text">
                    @if (c.hero(section).availability) {
                      <p class="mn-avail"><span class="mn-avail-dot"></span>{{ c.hero(section).availability }}</p>
                    }
                    <h1 class="mn-name">{{ c.hero(section).headline || portfolio().username }}</h1>
                    @if (c.hero(section).subheadline) {
                      <p class="mn-lede">{{ c.hero(section).subheadline }}</p>
                    }
                    @if (c.hero(section).locationLabel || portfolio().location) {
                      <p class="mn-loc">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 21s7-5.7 7-11a7 7 0 10-14 0c0 5.3 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
                        {{ c.hero(section).locationLabel || portfolio().location }}
                      </p>
                    }
                    <div class="mn-actions">
                      @if (c.hero(section).ctaLabel && hasUrl(c.hero(section).ctaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).ctaUrl)" class="mn-btn">{{ c.hero(section).ctaLabel }}</a>
                      }
                      @if (c.hero(section).secondaryCtaLabel && hasUrl(c.hero(section).secondaryCtaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).secondaryCtaUrl)" class="mn-btn-ghost">{{ c.hero(section).secondaryCtaLabel }}</a>
                      }
                    </div>
                    @if (links().length) {
                      <div class="mn-social">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                          </a>
                        }
                      </div>
                    }
                  </div>

                  @if (!heroCentered()) {
                    <div class="mn-portrait">
                      @if (c.hero(section).photoUrl) {
                        <img [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                             [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                             width="320" height="400" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                      } @else {
                        <div class="mn-portrait-fallback" aria-hidden="true">{{ initials(c.hero(section).headline || portfolio().username) }}</div>
                      }
                    </div>
                  }
                </div>
              }

              <!-- ── About ────────────────────────────────────────────── -->
              @case ('about') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'About') }}</h2>
                  <div class="mn-col">
                    @if (c.about(section).body) {
                      <div class="mn-prose">{{ c.about(section).body }}</div>
                    }
                    @if (c.about(section).highlights.length) {
                      <ul class="mn-facts">
                        @for (h of c.about(section).highlights; track $index) { <li>{{ h }}</li> }
                      </ul>
                    }
                  </div>
                </div>
              }

              <!-- ── Skills ───────────────────────────────────────────── -->
              @case ('skills') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Skills') }}</h2>
                  <div class="mn-col mn-skillset">
                    @for (g of c.skills(section).groups; track g.id) {
                      @if (g.items.length) {
                        <div class="mn-skillgroup">
                          <p class="mn-skillgroup-name">{{ g.label }}</p>
                          <p class="mn-skilllist">
                            @for (item of g.items; track $index; let last = $last) {<span>{{ item.name }}</span>@if (!last) {<span class="mn-sep" aria-hidden="true">/</span>}}
                          </p>
                        </div>
                      }
                    }
                  </div>
                </div>
              }

              <!-- ── Experience ───────────────────────────────────────── -->
              @case ('experience') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Experience') }}</h2>
                  <div class="mn-col">
                    @for (item of c.experience(section).items; track item.id) {
                      <article class="mn-entry">
                        <p class="mn-entry-meta">{{ dateRange(item.startDate, item.endDate, item.current) }}</p>
                        <h3 class="mn-entry-title">{{ item.role }}</h3>
                        <p class="mn-entry-sub">{{ item.company }}@if (item.location) {<span class="mn-dot">·</span>{{ item.location }}}</p>
                        @if (item.bullets.length) {
                          <ul class="mn-bullets">
                            @for (b of item.bullets; track $index) { <li>{{ b }}</li> }
                          </ul>
                        }
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Education ────────────────────────────────────────── -->
              @case ('education') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Education') }}</h2>
                  <div class="mn-col">
                    @for (e of c.education(section).items; track $index) {
                      <article class="mn-entry">
                        <p class="mn-entry-meta">{{ dateRange(e.startDate, e.endDate, false) }}</p>
                        <h3 class="mn-entry-title">{{ e.degree }}@if (e.field) {<span>, {{ e.field }}</span>}</h3>
                        <p class="mn-entry-sub">{{ e.institution }}@if (e.grade) {<span class="mn-dot">·</span>{{ e.grade }}}</p>
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Projects ─────────────────────────────────────────── -->
              @case ('projects') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Projects') }}</h2>
                  <div class="mn-col mn-projects">
                    @for (p of c.projects(section).items; track $index) {
                      <article class="mn-project">
                        @if (p.imageUrl) {
                          <a class="mn-project-shot" [pfAnchor]="normalizeUrl(p.url || p.githubUrl)" [attr.target]="p.url || p.githubUrl ? '_blank' : null" rel="noopener">
                            <img [src]="resolveMediaUrl(p.imageUrl)" [alt]="p.title + ' — project screenshot'" loading="lazy" width="360" height="225" pfImg="cover">
                          </a>
                        }
                        <div class="mn-project-body">
                          <div class="mn-project-head">
                            <h3 class="mn-entry-title">{{ p.title }}</h3>
                            @if (p.year) { <span class="mn-year">{{ p.year }}</span> }
                          </div>
                          @if (p.role) { <p class="mn-entry-sub">{{ p.role }}</p> }
                          @if (p.description) { <p class="mn-project-desc">{{ p.description }}</p> }
                          @if (p.outcome) { <p class="mn-outcome">{{ p.outcome }}</p> }
                          @if (p.tags.length) {
                            <p class="mn-tags">
                              @for (t of p.tags; track $index) { <span>{{ t }}</span> }
                            </p>
                          }
                          <p class="mn-links">
                            @if (p.url) { <a [href]="normalizeUrl(p.url)" target="_blank" rel="noopener">Live site<span aria-hidden="true">→</span></a> }
                            @if (p.githubUrl) { <a [href]="normalizeUrl(p.githubUrl)" target="_blank" rel="noopener">Source<span aria-hidden="true">→</span></a> }
                          </p>
                        </div>
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Services ─────────────────────────────────────────── -->
              @case ('services') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Services') }}</h2>
                  <div class="mn-col">
                    @for (s of c.services(section).items; track $index) {
                      <article class="mn-entry">
                        <div class="mn-project-head">
                          <h3 class="mn-entry-title">{{ s.title }}</h3>
                          @if (s.priceFrom) { <span class="mn-year">{{ s.priceFrom }}</span> }
                        </div>
                        @if (s.description) { <p class="mn-project-desc">{{ s.description }}</p> }
                        @if (s.bullets.length) {
                          <ul class="mn-bullets">
                            @for (b of s.bullets; track $index) { <li>{{ b }}</li> }
                          </ul>
                        }
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Achievements ─────────────────────────────────────── -->
              @case ('achievements') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Achievements') }}</h2>
                  <div class="mn-col">
                    @for (a of c.achievements(section).items; track $index) {
                      <article class="mn-entry">
                        @if (a.date) { <p class="mn-entry-meta">{{ a.date }}</p> }
                        <h3 class="mn-entry-title">{{ a.title }}</h3>
                        @if (a.issuer) { <p class="mn-entry-sub">{{ a.issuer }}</p> }
                        @if (a.description) { <p class="mn-project-desc">{{ a.description }}</p> }
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Certifications ───────────────────────────────────── -->
              @case ('certifications') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Certifications') }}</h2>
                  <div class="mn-col">
                    @for (cert of c.certifications(section).items; track $index) {
                      <article class="mn-entry mn-entry-tight">
                        <div class="mn-project-head">
                          <h3 class="mn-entry-title">{{ cert.name }}</h3>
                          @if (cert.issueDate) { <span class="mn-year">{{ cert.issueDate }}</span> }
                        </div>
                        <p class="mn-entry-sub">{{ cert.issuer }}@if (cert.credentialId) {<span class="mn-dot">·</span>ID {{ cert.credentialId }}}</p>
                        @if (cert.credentialUrl) {
                          <p class="mn-links"><a [href]="normalizeUrl(cert.credentialUrl)" target="_blank" rel="noopener">Verify<span aria-hidden="true">→</span></a></p>
                        }
                      </article>
                    }
                  </div>
                </div>
              }

              <!-- ── Testimonials ─────────────────────────────────────── -->
              @case ('testimonials') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Testimonials') }}</h2>
                  <div class="mn-col">
                    @for (t of c.testimonials(section).items; track $index) {
                      <figure class="mn-quote">
                        <blockquote>{{ t.quote }}</blockquote>
                        <figcaption>
                          @if (t.avatarUrl) { <img [src]="resolveMediaUrl(t.avatarUrl)" [alt]="t.author" width="36" height="36" loading="lazy" pfImg="avatar" [pfImgName]="t.author"> }
                          <span><strong>{{ t.author }}</strong>@if (t.role) {<span class="mn-dot">·</span>{{ t.role }}}</span>
                        </figcaption>
                      </figure>
                    }
                  </div>
                </div>
              }

              <!-- ── Resume ───────────────────────────────────────────── -->
              @case ('resume') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Resume') }}</h2>
                  <div class="mn-col">
                    @if (c.resume(section).description) { <p class="mn-project-desc">{{ c.resume(section).description }}</p> }
                    <p class="mn-actions">
                      <a class="mn-btn" [href]="resumeHref(section)" target="_blank" rel="noopener">
                        {{ c.resume(section).buttonLabel || 'Download CV' }}
                      </a>
                    </p>
                  </div>
                </div>
              }

              <!-- ── Blog ─────────────────────────────────────────────── -->
              @case ('blog') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Writing') }}</h2>
                  <div class="mn-col">
                    @for (post of c.blog(section).items; track $index) {
                      <a class="mn-post" [pfAnchor]="normalizeUrl(post.url)" target="_blank" rel="noopener">
                        @if (post.date) { <p class="mn-entry-meta">{{ post.date }}</p> }
                        <h3 class="mn-entry-title">{{ post.title }}</h3>
                        @if (post.excerpt) { <p class="mn-project-desc">{{ post.excerpt }}</p> }
                      </a>
                    }
                  </div>
                </div>
              }

              <!-- ── Custom ───────────────────────────────────────────── -->
              @case ('custom') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'More') }}</h2>
                  <div class="mn-col">
                    @if (c.custom(section).body) { <div class="mn-prose">{{ c.custom(section).body }}</div> }
                    @if (c.custom(section).items.length) {
                      <div class="mn-custom" [class.mn-custom-stats]="c.custom(section).layout === 'stats'">
                        @for (item of c.custom(section).items; track $index) {
                          <div class="mn-custom-item">
                            <p class="mn-custom-title">{{ item.title }}</p>
                            @if (item.description) { <p class="mn-custom-desc">{{ item.description }}</p> }
                          </div>
                        }
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- ── Social ───────────────────────────────────────────── -->
              @case ('social') {
                <div class="mn-row">
                  <h2 class="mn-label">{{ heading(section, 'Elsewhere') }}</h2>
                  <div class="mn-col mn-elsewhere">
                    @for (l of links(); track l.key) {
                      <a [href]="l.url" target="_blank" rel="noopener me">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                        {{ l.label }}
                      </a>
                    }
                  </div>
                </div>
              }

              <!-- ── Contact ──────────────────────────────────────────── -->
              @case ('contact') {
                <div class="mn-row" id="contact">
                  <h2 class="mn-label">{{ heading(section, 'Contact') }}</h2>
                  <div class="mn-col">
                    @if (c.contact(section).intro) { <p class="mn-lede mn-lede-sm">{{ c.contact(section).intro }}</p> }

                    <dl class="mn-contact-list">
                      @if (c.contact(section).showEmail && portfolio().email) {
                        <div><dt>Email</dt><dd><a [href]="'mailto:' + portfolio().email">{{ portfolio().email }}</a></dd></div>
                      }
                      @if (c.contact(section).showPhone && portfolio().phone) {
                        <div><dt>Phone</dt><dd><a [href]="normalizeUrl(portfolio().phone)">{{ portfolio().phone }}</a></dd></div>
                      }
                      @if (c.contact(section).showLocation && portfolio().location) {
                        <div><dt>Location</dt><dd>{{ portfolio().location }}</dd></div>
                      }
                      @if (wa(section)) {
                        <div><dt>WhatsApp</dt><dd><a [href]="wa(section)" target="_blank" rel="noopener">Message on WhatsApp</a></dd></div>
                      }
                    </dl>

                    @if (c.contact(section).showForm) {
                      <div class="mn-form">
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
    .mn-root section[id] { scroll-margin-top: 5rem; }
    .mn-root[data-pf-nav-hidden] section[id] { scroll-margin-top: 0; }

    /* An anchor whose destination is empty renders with no href at all (see
       PortfolioAnchorDirective) — make sure it also stops *looking* clickable. */
    .mn-root a:not([href]) { cursor: default; }

    .mn-root {
      background: var(--pf-bg);
      color: var(--pf-text);
      font-family: var(--pf-font-body);
      font-size: var(--pf-body);
      line-height: 1.65;
      min-height: 100%;
      overflow-x: hidden;
    }
    .mn-wrap { max-width: var(--pf-max-w); margin-inline: auto; padding-inline: 1.25rem; }
    @media (min-width: 640px) { .mn-wrap { padding-inline: 2rem; } }

    /* Hairline rule between sections is the whole visual system here — no cards. */
    .mn-section + .mn-section { border-top: 1px solid var(--pf-border); }
    .mn-section.mn-tinted { border-top-color: transparent; }

    /* ── Hero ── */
    .mn-hero { display: grid; gap: clamp(2rem, 5vw, 4rem); align-items: center; }
    @media (min-width: 820px) {
      .mn-hero { grid-template-columns: minmax(0, 1fr) auto; }
      .mn-hero.mn-hero-stacked { grid-template-columns: minmax(0, 1fr); }
    }
    .mn-hero-centered { text-align: center; justify-items: center; }
    .mn-hero-centered .mn-actions, .mn-hero-centered .mn-social { justify-content: center; }
    .mn-hero-centered .mn-lede { margin-inline: auto; }

    .mn-avail {
      display: inline-flex; align-items: center; gap: .5rem;
      font-size: .78rem; font-weight: 600; letter-spacing: .04em;
      color: var(--pf-accent); margin-bottom: 1.1rem;
    }
    .mn-avail-dot {
      width: 7px; height: 7px; border-radius: 999px; background: currentColor;
      box-shadow: 0 0 0 3px var(--pf-accent-soft);
    }
    .mn-name {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h1);
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 1.04;
      color: var(--pf-heading);
      text-wrap: balance;
    }
    .mn-lede {
      margin-top: 1.25rem; max-width: 46ch;
      font-size: var(--pf-lead); line-height: 1.6; color: var(--pf-muted);
    }
    .mn-lede-sm { font-size: var(--pf-body); margin-top: 0; margin-bottom: 1.75rem; }
    .mn-loc {
      margin-top: 1rem; display: inline-flex; align-items: center; gap: .4rem;
      font-size: .88rem; color: var(--pf-muted);
    }
    .mn-loc svg { width: 15px; height: 15px; }

    .mn-portrait img, .mn-portrait-fallback {
      width: clamp(140px, 34vw, 280px); aspect-ratio: 4 / 5; object-fit: cover;
      border-radius: var(--pf-radius-lg); display: block;
    }
    .mn-portrait-fallback {
      display: grid; place-items: center;
      background: var(--pf-accent-soft); color: var(--pf-accent);
      font-size: clamp(2rem, 6vw, 3.4rem); font-weight: 700; letter-spacing: -.02em;
    }

    /* ── Buttons ── */
    .mn-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 2rem; }
    .mn-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .72rem 1.4rem; font-size: .92rem; font-weight: 600;
      border-radius: var(--pf-radius-pill);
      background: var(--pf-btn-bg); color: var(--pf-btn-fg);
      border: 1px solid var(--pf-btn-border);
      transition: opacity .15s ease;
    }
    .mn-btn:hover { opacity: .88; }
    .mn-btn-ghost {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .72rem 1.4rem; font-size: .92rem; font-weight: 600;
      border-radius: var(--pf-radius-pill);
      border: 1px solid var(--pf-border); color: var(--pf-heading);
      transition: border-color .15s ease;
    }
    .mn-btn-ghost:hover { border-color: var(--pf-accent); }

    .mn-social { display: flex; flex-wrap: wrap; gap: .4rem; margin-top: 1.5rem; }
    .mn-social a {
      width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius-pill);
      color: var(--pf-text); transition: all .15s ease;
    }
    .mn-social svg { width: 17px; height: 17px; }
    .mn-social a:hover { color: var(--pf-accent); border-color: var(--pf-accent); }

    /* ── The two-column label rail ── */
    .mn-row { display: grid; gap: 1rem; }
    @media (min-width: 820px) {
      .mn-row { grid-template-columns: 180px minmax(0, 1fr); gap: 3rem; }
    }
    .mn-label {
      font-size: .74rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase;
      color: var(--pf-muted); padding-top: .4rem;
    }
    .mn-col { min-width: 0; }

    .mn-prose { white-space: pre-line; font-size: var(--pf-lead); line-height: 1.72; color: var(--pf-text); max-width: 68ch; }
    .mn-facts {
      display: grid; gap: .55rem; margin-top: 1.75rem;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    }
    .mn-facts li {
      font-size: .9rem; color: var(--pf-heading); font-weight: 500;
      padding-left: 1rem; position: relative;
    }
    .mn-facts li::before {
      content: ''; position: absolute; left: 0; top: .62em;
      width: 5px; height: 5px; border-radius: 999px; background: var(--pf-accent);
    }

    /* ── Skills ── */
    .mn-skillset { display: grid; gap: 1.6rem; }
    .mn-skillgroup-name { font-size: .9rem; font-weight: 600; color: var(--pf-heading); margin-bottom: .4rem; }
    .mn-skilllist { font-size: .95rem; color: var(--pf-muted); line-height: 2; }
    .mn-sep { padding-inline: .55rem; opacity: .45; }

    /* ── Entries (experience / education / awards) ── */
    .mn-entry { padding-block: 1.6rem; }
    .mn-entry:first-child { padding-top: 0; }
    .mn-entry + .mn-entry { border-top: 1px solid var(--pf-border); }
    .mn-entry-tight { padding-block: 1.1rem; }
    .mn-entry-meta {
      font-size: .76rem; font-weight: 600; letter-spacing: .09em; text-transform: uppercase;
      color: var(--pf-muted); margin-bottom: .45rem;
    }
    .mn-entry-title {
      font-family: var(--pf-font-head); font-size: var(--pf-h3); font-weight: 600;
      color: var(--pf-heading); letter-spacing: -.012em; line-height: 1.3;
    }
    .mn-entry-sub { font-size: .92rem; color: var(--pf-muted); margin-top: .2rem; }
    .mn-dot { padding-inline: .45rem; opacity: .5; }
    .mn-bullets { margin-top: .9rem; display: grid; gap: .5rem; }
    .mn-bullets li {
      font-size: .94rem; color: var(--pf-text); padding-left: 1.1rem; position: relative; line-height: 1.6;
    }
    .mn-bullets li::before {
      content: ''; position: absolute; left: 0; top: .66em;
      width: 6px; height: 1px; background: var(--pf-accent);
    }

    /* ── Projects: image + text rows, still ruled, never carded ── */
    .mn-projects { display: grid; }
    .mn-project { display: grid; gap: 1.25rem; padding-block: 2rem; }
    .mn-project:first-child { padding-top: 0; }
    .mn-project + .mn-project { border-top: 1px solid var(--pf-border); }
    @media (min-width: 720px) { .mn-project { grid-template-columns: 300px minmax(0, 1fr); gap: 2rem; } }
    .mn-project-shot { display: block; overflow: hidden; border-radius: var(--pf-radius); background: var(--pf-surface); }
    .mn-project-shot img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; display: block; transition: transform .4s ease; }
    .mn-project-shot:hover img { transform: scale(1.03); }
    .mn-project-body { min-width: 0; }
    .mn-project-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; }
    .mn-year { font-size: .8rem; color: var(--pf-muted); white-space: nowrap; font-variant-numeric: tabular-nums; }
    .mn-project-desc { margin-top: .6rem; font-size: .95rem; color: var(--pf-muted); line-height: 1.65; max-width: 62ch; }
    .mn-outcome {
      margin-top: .75rem; font-size: .88rem; font-weight: 600; color: var(--pf-accent);
    }
    .mn-tags { margin-top: .9rem; display: flex; flex-wrap: wrap; gap: .4rem; }
    .mn-tags span {
      font-size: .76rem; font-weight: 500; color: var(--pf-muted);
      padding: .22rem .6rem; border: 1px solid var(--pf-border); border-radius: var(--pf-radius-sm);
    }
    .mn-links { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: 1.25rem; }
    .mn-links a {
      font-size: .86rem; font-weight: 600; color: var(--pf-heading);
      display: inline-flex; align-items: center; gap: .35rem; min-height: 24px;
      border-bottom: 1px solid var(--pf-accent-line); padding-bottom: 1px;
      transition: color .15s ease;
    }
    .mn-links a:hover { color: var(--pf-accent); }

    /* ── Quotes ── */
    .mn-quote { padding-block: 1.75rem; }
    .mn-quote:first-child { padding-top: 0; }
    .mn-quote + .mn-quote { border-top: 1px solid var(--pf-border); }
    .mn-quote blockquote {
      font-size: var(--pf-lead); line-height: 1.6; color: var(--pf-heading);
      padding-left: 1.1rem; border-left: 2px solid var(--pf-accent);
    }
    .mn-quote figcaption {
      margin-top: .9rem; padding-left: 1.1rem; display: flex; align-items: center; gap: .6rem;
      font-size: .88rem; color: var(--pf-muted);
    }
    .mn-quote figcaption img { width: 34px; height: 34px; border-radius: 999px; object-fit: cover; }
    .mn-quote figcaption strong { color: var(--pf-heading); font-weight: 600; }

    /* ── Posts ── */
    .mn-post { display: block; padding-block: 1.4rem; transition: opacity .15s ease; }
    .mn-post:first-child { padding-top: 0; }
    .mn-post + .mn-post { border-top: 1px solid var(--pf-border); }
    .mn-post:hover { opacity: .72; }

    /* ── Custom ── */
    .mn-custom { display: grid; gap: 1.1rem; margin-top: 1.5rem; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
    .mn-custom-stats { text-align: left; }
    .mn-custom-stats .mn-custom-title { font-size: clamp(1.6rem, 1rem + 2.2vw, 2.4rem); color: var(--pf-accent); letter-spacing: -.03em; }
    .mn-custom-title { font-family: var(--pf-font-head); font-weight: 600; color: var(--pf-heading); }
    .mn-custom-desc { font-size: .9rem; color: var(--pf-muted); margin-top: .3rem; }

    /* ── Elsewhere ── */
    .mn-elsewhere { display: flex; flex-wrap: wrap; gap: .6rem; }
    .mn-elsewhere a {
      display: inline-flex; align-items: center; gap: .5rem;
      padding: .55rem 1rem; font-size: .88rem; font-weight: 500;
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius-pill);
      color: var(--pf-heading); transition: all .15s ease;
    }
    .mn-elsewhere svg { width: 16px; height: 16px; }
    .mn-elsewhere a:hover { border-color: var(--pf-accent); color: var(--pf-accent); }

    /* ── Contact ── */
    .mn-contact-list { display: grid; gap: 1rem; margin-bottom: 2.25rem; }
    .mn-contact-list > div { display: grid; grid-template-columns: 96px minmax(0, 1fr); gap: 1rem; align-items: baseline; }
    .mn-contact-list dt {
      font-size: .74rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--pf-muted);
    }
    .mn-contact-list dd { font-size: .98rem; color: var(--pf-heading); word-break: break-word; }
    .mn-contact-list dd a {
      display: inline-flex; align-items: center; min-height: 24px;
      border-bottom: 1px solid var(--pf-accent-line); padding-bottom: 1px;
    }
    .mn-contact-list dd a:hover { color: var(--pf-accent); }
    .mn-form { padding-top: 2rem; border-top: 1px solid var(--pf-border); }
  `],
})
export class MinimalThemeComponent {
  readonly portfolio = input.required<PortfolioData>();
  /** True only on the real published page — gates live contact-form delivery. */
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
  readonly heroCentered = computed(() => this.portfolio().theme.heroLayout === 'centered');
  readonly heroStacked = computed(() => this.portfolio().theme.heroLayout === 'stacked');

  pad(section: PortfolioSection): string { return blockPadding(section.style?.padding); }
  bg(section: PortfolioSection): string | null { return blockBackground(section.style?.background); }

  wa(section: PortfolioSection): string { return whatsappLink(cfg.contact(section).whatsapp); }

  resumeHref(section: PortfolioSection): string {
    const r = cfg.resume(section);
    return r.fileUrl ? resolveMediaUrl(r.fileUrl) : `/r/${r.resumeId}`;
  }
}
