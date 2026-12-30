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
 * Template 3 — Executive Pro (premium).
 *
 * Identity: a printed annual report. The hero is a centred masthead framed by
 * double rules; every section heading is small-caps, letterspaced and centred
 * between hairlines; the career history runs down a year rail rather than
 * sitting in cards. Nothing is rounded and nothing floats — the only decoration
 * is the rule. Headings default to a serif, which is what separates it from
 * Minimal's sans restraint even when both are set in the same palette.
 *
 * Intended for senior professionals, consultants and managers.
 */
@Component({
  selector: 'app-executive-theme',
  standalone: true,
  imports: [ImageFallbackDirective, ThemeTokensDirective, PortfolioAnchorDirective, SiteNavComponent, SiteFooterComponent, PortfolioContactFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="ex-root" data-pf-root [appThemeTokens]="portfolio().theme" id="top"
         [attr.data-pf-nav-hidden]="portfolio().theme.navStyle === 'hidden' ? '' : null">

      @if (portfolio().theme.navStyle !== 'hidden') {
        <app-site-nav [portfolio]="portfolio()"
                      [variant]="portfolio().theme.navStyle === 'minimal' ? 'rule' : portfolio().theme.navStyle === 'centered' ? 'centered' : 'solid'" />
      }

      @for (section of sections(); track section.id) {
        <section [id]="section.id"
                 class="ex-section"
                 [style.padding-block]="pad(section)"
                 [style.background]="bg(section)">
          <div class="ex-wrap">
            @switch (section.type) {

              <!-- ── Hero: centred masthead ───────────────────────────── -->
              @case ('hero') {
                <div class="ex-masthead" [class.ex-masthead-split]="heroSplit()">
                  @if (heroSplit()) {
                    <div class="ex-portrait">
                      @if (c.hero(section).photoUrl) {
                        <img [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                             [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                             width="300" height="360" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                      } @else {
                        <div class="ex-portrait-empty" aria-hidden="true">{{ initials(c.hero(section).headline || portfolio().username) }}</div>
                      }
                    </div>
                  }

                  <div class="ex-masthead-body">
                    @if (c.hero(section).availability) {
                      <p class="ex-overline">{{ c.hero(section).availability }}</p>
                    }
                    <h1 class="ex-name">{{ c.hero(section).headline || portfolio().username }}</h1>
                    <div class="ex-rule-pair" aria-hidden="true"><span></span><span></span></div>
                    @if (c.hero(section).subheadline) {
                      <p class="ex-role">{{ c.hero(section).subheadline }}</p>
                    }
                    @if (c.hero(section).locationLabel || portfolio().location) {
                      <p class="ex-place">{{ c.hero(section).locationLabel || portfolio().location }}</p>
                    }
                    <div class="ex-actions">
                      @if (c.hero(section).ctaLabel && hasUrl(c.hero(section).ctaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).ctaUrl)" class="ex-btn">{{ c.hero(section).ctaLabel }}</a>
                      }
                      @if (c.hero(section).secondaryCtaLabel && hasUrl(c.hero(section).secondaryCtaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).secondaryCtaUrl)" class="ex-btn-text">{{ c.hero(section).secondaryCtaLabel }}</a>
                      }
                    </div>
                  </div>

                  @if (!heroSplit() && c.hero(section).photoUrl) {
                    <div class="ex-portrait ex-portrait-centred">
                      <img [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                           [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                           width="180" height="180" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                    </div>
                  }
                </div>
              }

              <!-- ── About ────────────────────────────────────────────── -->
              @case ('about') {
                <h2 class="ex-h2">{{ heading(section, 'Profile') }}</h2>
                <div class="ex-profile">
                  @if (c.about(section).body) { <div class="ex-prose">{{ c.about(section).body }}</div> }
                  @if (c.about(section).highlights.length) {
                    <dl class="ex-keyfacts">
                      @for (h of c.about(section).highlights; track $index) {
                        <div><dd>{{ h }}</dd></div>
                      }
                    </dl>
                  }
                </div>
              }

              <!-- ── Skills: ruled competency columns ─────────────────── -->
              @case ('skills') {
                <h2 class="ex-h2">{{ heading(section, 'Core Competencies') }}</h2>
                <div class="ex-competency">
                  @for (g of c.skills(section).groups; track g.id) {
                    @if (g.items.length) {
                      <div class="ex-competency-col">
                        <p class="ex-overline ex-overline-left">{{ g.label }}</p>
                        <ul>
                          @for (item of g.items; track $index) { <li>{{ item.name }}</li> }
                        </ul>
                      </div>
                    }
                  }
                </div>
              }

              <!-- ── Experience: year rail ────────────────────────────── -->
              @case ('experience') {
                <h2 class="ex-h2">{{ heading(section, 'Experience') }}</h2>
                <ol class="ex-rail">
                  @for (item of c.experience(section).items; track item.id) {
                    <li class="ex-rail-item">
                      <div class="ex-rail-marker" aria-hidden="true"></div>
                      <p class="ex-rail-when">{{ dateRange(item.startDate, item.endDate, item.current) }}</p>
                      <h3 class="ex-h3">{{ item.role }}</h3>
                      <p class="ex-org">{{ item.company }}@if (item.location) {<span class="ex-sep">·</span>{{ item.location }}}</p>
                      @if (item.bullets.length) {
                        <ul class="ex-points">
                          @for (b of item.bullets; track $index) { <li>{{ b }}</li> }
                        </ul>
                      }
                    </li>
                  }
                </ol>
              }

              <!-- ── Education ────────────────────────────────────────── -->
              @case ('education') {
                <h2 class="ex-h2">{{ heading(section, 'Education') }}</h2>
                <div class="ex-index">
                  @for (e of c.education(section).items; track $index) {
                    <div class="ex-index-row">
                      <div>
                        <h3 class="ex-h3">{{ e.degree }}@if (e.field) {<span>, {{ e.field }}</span>}</h3>
                        <p class="ex-org">{{ e.institution }}@if (e.grade) {<span class="ex-sep">·</span>{{ e.grade }}}</p>
                      </div>
                      <p class="ex-index-when">{{ dateRange(e.startDate, e.endDate, false) }}</p>
                    </div>
                  }
                </div>
              }

              <!-- ── Achievements ─────────────────────────────────────── -->
              @case ('achievements') {
                <h2 class="ex-h2">{{ heading(section, 'Achievements & Awards') }}</h2>
                <div class="ex-index">
                  @for (a of c.achievements(section).items; track $index) {
                    <div class="ex-index-row">
                      <div>
                        <h3 class="ex-h3">{{ a.title }}</h3>
                        @if (a.issuer) { <p class="ex-org">{{ a.issuer }}</p> }
                        @if (a.description) { <p class="ex-note">{{ a.description }}</p> }
                      </div>
                      @if (a.date) { <p class="ex-index-when">{{ a.date }}</p> }
                    </div>
                  }
                </div>
              }

              <!-- ── Certifications ───────────────────────────────────── -->
              @case ('certifications') {
                <h2 class="ex-h2">{{ heading(section, 'Certifications') }}</h2>
                <div class="ex-index">
                  @for (cert of c.certifications(section).items; track $index) {
                    <div class="ex-index-row">
                      <div>
                        <h3 class="ex-h3">{{ cert.name }}</h3>
                        <p class="ex-org">{{ cert.issuer }}@if (cert.credentialId) {<span class="ex-sep">·</span>ID {{ cert.credentialId }}}</p>
                        @if (cert.credentialUrl) {
                          <p class="ex-note"><a [href]="normalizeUrl(cert.credentialUrl)" target="_blank" rel="noopener" class="ex-link">Verify credential</a></p>
                        }
                      </div>
                      @if (cert.issueDate) { <p class="ex-index-when">{{ cert.issueDate }}</p> }
                    </div>
                  }
                </div>
              }

              <!-- ── Projects / engagements ───────────────────────────── -->
              @case ('projects') {
                <h2 class="ex-h2">{{ heading(section, 'Selected Engagements') }}</h2>
                <div class="ex-engagements">
                  @for (p of c.projects(section).items; track $index) {
                    <article class="ex-engagement">
                      @if (p.imageUrl) {
                        <figure class="ex-engagement-art">
                          <img [src]="resolveMediaUrl(p.imageUrl)" [alt]="'Engagement image for ' + p.title" width="300" height="200" loading="lazy" pfImg="cover">
                        </figure>
                      }
                      <div class="ex-engagement-body">
                        <div class="ex-engagement-head">
                          <h3 class="ex-h3">{{ p.title }}</h3>
                          @if (p.year) { <p class="ex-index-when">{{ p.year }}</p> }
                        </div>
                        @if (p.role) { <p class="ex-org">{{ p.role }}</p> }
                        @if (p.description) { <p class="ex-note">{{ p.description }}</p> }
                        @if (p.outcome) { <p class="ex-outcome">{{ p.outcome }}</p> }
                        @if (p.tags.length) {
                          <p class="ex-keywords">
                            @for (t of p.tags; track $index; let last = $last) {<span>{{ t }}</span>@if (!last) {<span class="ex-sep" aria-hidden="true">·</span>}}
                          </p>
                        }
                        @if (p.url || p.githubUrl) {
                          <p class="ex-note">
                            @if (p.url) { <a [href]="normalizeUrl(p.url)" target="_blank" rel="noopener" class="ex-link">View</a> }
                            @if (p.githubUrl) { <a [href]="normalizeUrl(p.githubUrl)" target="_blank" rel="noopener" class="ex-link">Repository</a> }
                          </p>
                        }
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Services / advisory ──────────────────────────────── -->
              @case ('services') {
                <h2 class="ex-h2">{{ heading(section, 'Advisory Services') }}</h2>
                <div class="ex-services">
                  @for (s of c.services(section).items; track $index) {
                    <article class="ex-service">
                      <h3 class="ex-h3">{{ s.title }}</h3>
                      @if (s.description) { <p class="ex-note">{{ s.description }}</p> }
                      @if (s.bullets.length) {
                        <ul class="ex-points">
                          @for (b of s.bullets; track $index) { <li>{{ b }}</li> }
                        </ul>
                      }
                      @if (s.priceFrom) { <p class="ex-fee">{{ s.priceFrom }}</p> }
                    </article>
                  }
                </div>
              }

              <!-- ── Testimonials: full-width serif pull quote ────────── -->
              @case ('testimonials') {
                <h2 class="ex-h2">{{ heading(section, 'Recommendations') }}</h2>
                <div class="ex-quotes">
                  @for (t of c.testimonials(section).items; track $index) {
                    <figure class="ex-quote">
                      <span class="ex-quote-mark" aria-hidden="true">“</span>
                      <blockquote>{{ t.quote }}</blockquote>
                      <figcaption>
                        <span class="ex-quote-rule" aria-hidden="true"></span>
                        <strong>{{ t.author }}</strong>
                        @if (t.role) { <span class="ex-quote-role">{{ t.role }}</span> }
                      </figcaption>
                    </figure>
                  }
                </div>
              }

              <!-- ── Resume ───────────────────────────────────────────── -->
              @case ('resume') {
                <h2 class="ex-h2">{{ heading(section, 'Curriculum Vitae') }}</h2>
                <div class="ex-cv">
                  @if (c.resume(section).description) { <p class="ex-note ex-note-center">{{ c.resume(section).description }}</p> }
                  <a class="ex-btn" [href]="resumeHref(section)" target="_blank" rel="noopener">
                    {{ c.resume(section).buttonLabel || 'Download CV' }}
                  </a>
                </div>
              }

              <!-- ── Blog ─────────────────────────────────────────────── -->
              @case ('blog') {
                <h2 class="ex-h2">{{ heading(section, 'Publications' ) }}</h2>
                <div class="ex-index">
                  @for (post of c.blog(section).items; track $index) {
                    <a class="ex-index-row ex-index-link" [pfAnchor]="normalizeUrl(post.url)" target="_blank" rel="noopener">
                      <div>
                        <h3 class="ex-h3">{{ post.title }}</h3>
                        @if (post.excerpt) { <p class="ex-note">{{ post.excerpt }}</p> }
                      </div>
                      @if (post.date) { <p class="ex-index-when">{{ post.date }}</p> }
                    </a>
                  }
                </div>
              }

              <!-- ── Custom ───────────────────────────────────────────── -->
              @case ('custom') {
                <h2 class="ex-h2">{{ heading(section, 'Additional Information') }}</h2>
                @if (c.custom(section).body) { <div class="ex-prose">{{ c.custom(section).body }}</div> }
                @if (c.custom(section).items.length) {
                  @if (c.custom(section).layout === 'stats') {
                    <div class="ex-stats">
                      @for (item of c.custom(section).items; track $index) {
                        <div>
                          <p class="ex-stat-value">{{ item.title }}</p>
                          @if (item.description) { <p class="ex-overline ex-overline-left">{{ item.description }}</p> }
                        </div>
                      }
                    </div>
                  } @else {
                    <div class="ex-index">
                      @for (item of c.custom(section).items; track $index) {
                        <div class="ex-index-row">
                          <div>
                            <h3 class="ex-h3">{{ item.title }}</h3>
                            @if (item.description) { <p class="ex-note">{{ item.description }}</p> }
                          </div>
                        </div>
                      }
                    </div>
                  }
                }
              }

              <!-- ── Social ───────────────────────────────────────────── -->
              @case ('social') {
                <h2 class="ex-h2">{{ heading(section, 'Professional Profiles') }}</h2>
                <div class="ex-profiles">
                  @for (l of links(); track l.key) {
                    <a [href]="l.url" target="_blank" rel="noopener me">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                      {{ l.label }}
                    </a>
                  }
                </div>
              }

              <!-- ── Contact ──────────────────────────────────────────── -->
              @case ('contact') {
                <div id="contact">
                  <h2 class="ex-h2">{{ heading(section, 'Contact') }}</h2>
                  @if (c.contact(section).intro) { <p class="ex-note ex-note-center">{{ c.contact(section).intro }}</p> }
                  <div class="ex-contact">
                    <dl class="ex-contact-details">
                      @if (c.contact(section).showEmail && portfolio().email) {
                        <div><dt>Email</dt><dd><a [href]="'mailto:' + portfolio().email" class="ex-link">{{ portfolio().email }}</a></dd></div>
                      }
                      @if (c.contact(section).showPhone && portfolio().phone) {
                        <div><dt>Telephone</dt><dd><a [href]="normalizeUrl(portfolio().phone)" class="ex-link">{{ portfolio().phone }}</a></dd></div>
                      }
                      @if (c.contact(section).showLocation && portfolio().location) {
                        <div><dt>Based in</dt><dd>{{ portfolio().location }}</dd></div>
                      }
                      @if (wa(section)) {
                        <div><dt>WhatsApp</dt><dd><a [href]="wa(section)" target="_blank" rel="noopener" class="ex-link">Direct message</a></dd></div>
                      }
                    </dl>
                    @if (c.contact(section).showForm) {
                      <div class="ex-form">
                        <app-portfolio-contact-form
                          [username]="portfolio().username"
                          [live]="live()"
                          [ctaLabel]="c.contact(section).ctaLabel || 'Send enquiry'" />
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
    .ex-root section[id] { scroll-margin-top: 5rem; }
    .ex-root[data-pf-nav-hidden] section[id] { scroll-margin-top: 0; }

    /* An anchor whose destination is empty renders with no href at all (see
       PortfolioAnchorDirective) — make sure it also stops *looking* clickable. */
    .ex-root a:not([href]) { cursor: default; }

    .ex-root {
      background: var(--pf-bg);
      color: var(--pf-text);
      font-family: var(--pf-font-body);
      font-size: var(--pf-body);
      line-height: 1.7;
      min-height: 100%;
      overflow-x: hidden;
    }
    .ex-wrap { max-width: min(var(--pf-max-w), 1000px); margin-inline: auto; padding-inline: 1.25rem; }
    @media (min-width: 640px) { .ex-wrap { padding-inline: 2.5rem; } }

    /* Nothing is rounded in this template — the rule is the only ornament. */
    .ex-section + .ex-section { border-top: 1px solid var(--pf-border); }

    /* ── Masthead ── */
    .ex-masthead { text-align: center; }
    .ex-masthead-split { text-align: left; display: grid; gap: 2.5rem; align-items: center; }
    @media (min-width: 820px) { .ex-masthead-split { grid-template-columns: 240px minmax(0, 1fr); gap: 3.5rem; } }
    .ex-masthead-split .ex-rule-pair { justify-content: flex-start; }
    .ex-masthead-split .ex-actions { justify-content: flex-start; }

    .ex-overline {
      font-size: .72rem; font-weight: 600; letter-spacing: .24em; text-transform: uppercase;
      color: var(--pf-accent); margin-bottom: 1.25rem;
    }
    .ex-overline-left { letter-spacing: .18em; color: var(--pf-muted); margin-bottom: .75rem; }
    .ex-name {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h1);
      font-weight: 400;
      letter-spacing: -0.015em;
      line-height: 1.08;
      color: var(--pf-heading);
      text-wrap: balance;
    }
    .ex-rule-pair { display: flex; justify-content: center; gap: 0; margin-block: 1.5rem; }
    .ex-rule-pair span { display: block; width: 72px; height: 1px; background: var(--pf-accent); }
    .ex-rule-pair span + span { margin-top: 3px; margin-left: -72px; }
    .ex-role {
      font-size: .82rem; font-weight: 600; letter-spacing: .2em; text-transform: uppercase;
      color: var(--pf-text);
    }
    .ex-place { margin-top: .9rem; font-size: .88rem; color: var(--pf-muted); font-style: italic; }

    .ex-portrait img, .ex-portrait-empty {
      width: 100%; aspect-ratio: 5 / 6; object-fit: cover; display: block;
    }
    .ex-portrait-empty {
      display: grid; place-items: center; background: var(--pf-surface);
      font-family: var(--pf-font-head); font-size: clamp(2.4rem, 7vw, 4rem);
      color: var(--pf-accent); letter-spacing: .02em;
    }
    .ex-portrait-centred { margin: 2.5rem auto 0; width: 160px; }
    .ex-portrait-centred img { aspect-ratio: 1; border-radius: 999px; }

    .ex-actions { display: flex; flex-wrap: wrap; gap: 1.25rem; justify-content: center; margin-top: 2.25rem; }
    .ex-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .8rem 2rem; font-size: .76rem; font-weight: 700;
      letter-spacing: .18em; text-transform: uppercase;
      background: var(--pf-btn-bg); color: var(--pf-btn-fg);
      border: 1px solid var(--pf-btn-border);
      border-radius: var(--pf-radius-sm);
      transition: opacity .15s ease;
    }
    .ex-btn:hover { opacity: .85; }
    .ex-btn-text {
      display: inline-flex; align-items: center;
      font-size: .76rem; font-weight: 700; letter-spacing: .18em; text-transform: uppercase;
      color: var(--pf-heading); border-bottom: 1px solid var(--pf-accent); padding-bottom: 3px;
    }
    .ex-btn-text:hover { color: var(--pf-accent); }

    /* ── Section headings: centred small caps between hairlines ── */
    .ex-h2 {
      font-family: var(--pf-font-head);
      font-size: .82rem; font-weight: 700; letter-spacing: .26em; text-transform: uppercase;
      color: var(--pf-heading); text-align: center;
      display: flex; align-items: center; gap: 1.5rem;
      margin-bottom: clamp(2rem, 4vw, 3rem);
    }
    .ex-h2::before, .ex-h2::after {
      content: ''; flex: 1; height: 1px; background: var(--pf-border);
    }
    .ex-h3 {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h3); font-weight: 600; line-height: 1.3;
      color: var(--pf-heading); letter-spacing: -.005em;
    }
    .ex-org { margin-top: .25rem; font-size: .9rem; color: var(--pf-muted); font-style: italic; }
    .ex-sep { padding-inline: .5rem; opacity: .5; font-style: normal; }
    .ex-note { margin-top: .6rem; font-size: .94rem; color: var(--pf-muted); line-height: 1.68; max-width: 64ch; }
    .ex-note-center { margin-inline: auto; text-align: center; margin-bottom: 2rem; }
    .ex-link {
      display: inline-flex; align-items: center; min-height: 24px;
      color: var(--pf-heading); border-bottom: 1px solid var(--pf-accent-line);
      padding-bottom: 1px; margin-right: 1.25rem;
    }
    .ex-link:hover { color: var(--pf-accent); }

    /* ── Profile ── */
    .ex-profile { display: grid; gap: 2.5rem; }
    @media (min-width: 860px) { .ex-profile { grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 3.5rem; } }
    .ex-prose {
      white-space: pre-line;
      font-family: var(--pf-font-head);
      font-size: var(--pf-lead); line-height: 1.75; color: var(--pf-text); max-width: 64ch;
    }
    .ex-keyfacts { display: grid; }
    .ex-keyfacts > div { padding-block: .9rem; border-bottom: 1px solid var(--pf-border); }
    .ex-keyfacts > div:first-child { border-top: 1px solid var(--pf-border); }
    .ex-keyfacts dd { font-size: .92rem; font-weight: 600; color: var(--pf-heading); }

    /* ── Competencies ── */
    .ex-competency { display: grid; gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); }
    .ex-competency-col ul { display: grid; gap: .5rem; }
    .ex-competency-col li {
      font-size: .93rem; color: var(--pf-text);
      padding-block: .4rem; border-bottom: 1px solid var(--pf-border);
    }

    /* ── Year rail ── */
    .ex-rail { position: relative; padding-left: 1.75rem; }
    .ex-rail::before {
      content: ''; position: absolute; left: 4px; top: .6rem; bottom: .6rem;
      width: 1px; background: var(--pf-border);
    }
    .ex-rail-item { position: relative; padding-block: 1.6rem; }
    .ex-rail-item:first-child { padding-top: 0; }
    .ex-rail-marker {
      position: absolute; left: -1.75rem; top: 1.9rem;
      width: 9px; height: 9px; border-radius: 999px;
      background: var(--pf-bg); border: 1.5px solid var(--pf-accent);
    }
    .ex-rail-item:first-child .ex-rail-marker { top: .3rem; }
    .ex-rail-when {
      font-size: .74rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase;
      color: var(--pf-accent); margin-bottom: .5rem; font-variant-numeric: tabular-nums;
    }
    .ex-points { margin-top: .9rem; display: grid; gap: .55rem; }
    .ex-points li {
      font-size: .94rem; color: var(--pf-text); line-height: 1.65;
      padding-left: 1.2rem; position: relative;
    }
    .ex-points li::before {
      content: '·'; position: absolute; left: 0; color: var(--pf-accent); font-size: .8em; top: .1em;
    }

    /* ── Ruled index lists ── */
    .ex-index { display: grid; }
    .ex-index-row {
      display: grid; gap: .5rem; padding-block: 1.3rem;
      border-bottom: 1px solid var(--pf-border);
    }
    .ex-index-row:first-child { border-top: 1px solid var(--pf-border); }
    @media (min-width: 680px) {
      .ex-index-row { grid-template-columns: minmax(0, 1fr) auto; gap: 2rem; align-items: baseline; }
    }
    .ex-index-when {
      font-size: .78rem; font-weight: 600; letter-spacing: .12em; text-transform: uppercase;
      color: var(--pf-muted); white-space: nowrap; font-variant-numeric: tabular-nums;
    }
    .ex-index-link { transition: background .15s ease; }
    .ex-index-link:hover { background: var(--pf-surface); }

    /* ── Engagements ── */
    .ex-engagements { display: grid; }
    .ex-engagement {
      display: grid; gap: 1.5rem; padding-block: 2rem;
      border-bottom: 1px solid var(--pf-border);
    }
    .ex-engagement:first-child { border-top: 1px solid var(--pf-border); }
    @media (min-width: 740px) { .ex-engagement { grid-template-columns: 260px minmax(0, 1fr); gap: 2.5rem; } }
    .ex-engagement-art { margin: 0; }
    .ex-engagement-art img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; display: block; }
    .ex-engagement-body { min-width: 0; }
    .ex-engagement-head { display: flex; align-items: baseline; justify-content: space-between; gap: 1.5rem; }
    .ex-outcome {
      margin-top: .8rem; font-size: .9rem; font-weight: 600; color: var(--pf-heading);
      padding-left: .9rem; border-left: 2px solid var(--pf-accent);
    }
    .ex-keywords {
      margin-top: .9rem; font-size: .78rem; letter-spacing: .1em; text-transform: uppercase;
      color: var(--pf-muted);
    }

    /* ── Services ── */
    .ex-services { display: grid; gap: 0; }
    .ex-service { padding-block: 1.9rem; border-bottom: 1px solid var(--pf-border); }
    .ex-service:first-child { border-top: 1px solid var(--pf-border); }
    .ex-fee {
      margin-top: 1rem; font-size: .78rem; font-weight: 700;
      letter-spacing: .16em; text-transform: uppercase; color: var(--pf-accent);
    }

    /* ── Pull quotes ── */
    .ex-quotes { display: grid; gap: clamp(2.5rem, 5vw, 4rem); }
    .ex-quote { margin: 0; text-align: center; max-width: 48rem; margin-inline: auto; }
    .ex-quote-mark {
      display: block; font-family: var(--pf-font-head);
      font-size: 3.5rem; line-height: .6; color: var(--pf-accent); margin-bottom: 1rem;
    }
    .ex-quote blockquote {
      font-family: var(--pf-font-head);
      font-size: clamp(1.1rem, .95rem + .85vw, 1.6rem);
      font-weight: 400; font-style: italic; line-height: 1.55; color: var(--pf-heading);
      text-wrap: balance;
    }
    .ex-quote figcaption { margin-top: 1.6rem; }
    .ex-quote-rule { display: block; width: 40px; height: 1px; background: var(--pf-border); margin: 0 auto 1rem; }
    .ex-quote figcaption strong {
      display: block; font-size: .8rem; font-weight: 700;
      letter-spacing: .16em; text-transform: uppercase; color: var(--pf-heading);
    }
    .ex-quote-role { display: block; margin-top: .35rem; font-size: .85rem; color: var(--pf-muted); font-style: italic; }

    /* ── CV band ── */
    .ex-cv { text-align: center; }

    /* ── Stats ── */
    .ex-stats { display: grid; gap: 2rem; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); text-align: center; }
    .ex-stats .ex-overline-left { letter-spacing: .18em; text-align: center; margin-bottom: 0; margin-top: .5rem; }
    .ex-stat-value {
      font-family: var(--pf-font-head);
      font-size: clamp(2rem, 1.2rem + 2.8vw, 3.2rem); font-weight: 400;
      color: var(--pf-accent); line-height: 1;
    }

    /* ── Profiles ── */
    .ex-profiles { display: flex; flex-wrap: wrap; gap: 1.5rem; justify-content: center; }
    .ex-profiles a {
      display: inline-flex; align-items: center; gap: .5rem; min-height: 24px;
      font-size: .78rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase;
      color: var(--pf-heading); padding-bottom: 4px; border-bottom: 1px solid var(--pf-border);
      transition: all .15s ease;
    }
    .ex-profiles svg { width: 15px; height: 15px; }
    .ex-profiles a:hover { color: var(--pf-accent); border-bottom-color: var(--pf-accent); }

    /* ── Contact ── */
    .ex-contact { display: grid; gap: 2.5rem; }
    @media (min-width: 880px) { .ex-contact { grid-template-columns: minmax(0, .85fr) minmax(0, 1.3fr); gap: 3.5rem; align-items: start; } }
    .ex-contact-details { display: grid; }
    .ex-contact-details > div { padding-block: 1rem; border-bottom: 1px solid var(--pf-border); }
    .ex-contact-details > div:first-child { border-top: 1px solid var(--pf-border); }
    .ex-contact-details dt {
      font-size: .7rem; font-weight: 700; letter-spacing: .2em; text-transform: uppercase;
      color: var(--pf-muted); margin-bottom: .3rem;
    }
    .ex-contact-details dd { font-size: .95rem; color: var(--pf-heading); word-break: break-word; }
  `],
})
export class ExecutiveThemeComponent {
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
  /** The masthead is centred by default; `split` moves the portrait alongside it. */
  readonly heroSplit = computed(() => this.portfolio().theme.heroLayout === 'split');

  pad(section: PortfolioSection): string { return blockPadding(section.style?.padding); }
  bg(section: PortfolioSection): string | null { return blockBackground(section.style?.background); }

  wa(section: PortfolioSection): string { return whatsappLink(cfg.contact(section).whatsapp); }

  resumeHref(section: PortfolioSection): string {
    const r = cfg.resume(section);
    return r.fileUrl ? resolveMediaUrl(r.fileUrl) : `/r/${r.resumeId}`;
  }
}
