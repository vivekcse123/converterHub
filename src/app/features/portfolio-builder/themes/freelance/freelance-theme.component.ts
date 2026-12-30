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
  socialLinks, whatsappLink, contactAnchor, customHeading,
} from '../shared/theme-helpers';
import { blockBackground, blockPadding } from '../shared/design-tokens';

/**
 * Template 5 — Freelancer / Personal Brand (premium).
 *
 * Identity: a one-person studio site. Centred hero with a live availability
 * pill and a pair of CTAs, services as priced cards, work as numbered case
 * studies with an outcome line, and an accent CTA band before the footer. It is
 * the only template built around *converting an enquiry* rather than
 * presenting a record, which is why the contact affordance repeats.
 *
 * Intended for freelancers, consultants and independent professionals.
 */
@Component({
  selector: 'app-freelance-theme',
  standalone: true,
  imports: [ImageFallbackDirective, 
    ThemeTokensDirective,
    PortfolioAnchorDirective, SiteNavComponent, SiteFooterComponent,
    PortfolioContactFormComponent, ScrollRevealDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="fl-root" data-pf-root [appThemeTokens]="portfolio().theme" id="top"
         [attr.data-pf-nav-hidden]="portfolio().theme.navStyle === 'hidden' ? '' : null">

      @if (portfolio().theme.navStyle !== 'hidden') {
        <app-site-nav [portfolio]="portfolio()"
                      [variant]="portfolio().theme.navStyle === 'minimal' ? 'rule' : portfolio().theme.navStyle === 'centered' ? 'centered' : 'solid'"
                      [ctaLabel]="'Work with me'"
                      [ctaHref]="contactHref()" />
      }

      @for (section of sections(); track section.id) {
        <section [id]="section.id"
                 class="fl-section"
                 [style.padding-block]="pad(section)"
                 [style.background]="bg(section)">
          <div class="fl-wrap">
            @switch (section.type) {

              <!-- ── Hero ─────────────────────────────────────────────── -->
              @case ('hero') {
                <div class="fl-hero" [class.fl-hero-split]="heroSplit()">
                  <div class="fl-hero-body">
                    @if (c.hero(section).availability) {
                      <p class="fl-pill">
                        <span class="fl-pulse" aria-hidden="true"><i></i></span>
                        {{ c.hero(section).availability }}
                      </p>
                    }

                    @if (!heroSplit() && c.hero(section).photoUrl) {
                      <img class="fl-avatar-lg" [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                           [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                           width="112" height="112" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                    }

                    <h1 class="fl-name">{{ c.hero(section).headline || portfolio().username }}</h1>
                    @if (c.hero(section).subheadline) {
                      <p class="fl-pitch">{{ c.hero(section).subheadline }}</p>
                    }
                    @if (c.hero(section).locationLabel || portfolio().location) {
                      <p class="fl-where">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 21s7-5.7 7-11a7 7 0 10-14 0c0 5.3 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
                        {{ c.hero(section).locationLabel || portfolio().location }}
                      </p>
                    }

                    <div class="fl-actions">
                      <a [pfAnchor]="normalizeUrl(c.hero(section).ctaUrl) || contactHref()" class="fl-btn">
                        {{ c.hero(section).ctaLabel || 'Start a project' }}
                      </a>
                      @if (c.hero(section).secondaryCtaLabel && hasUrl(c.hero(section).secondaryCtaUrl)) {
                        <a [pfAnchor]="normalizeUrl(c.hero(section).secondaryCtaUrl)" class="fl-btn-soft">{{ c.hero(section).secondaryCtaLabel }}</a>
                      }
                    </div>

                    @if (links().length) {
                      <div class="fl-social">
                        @for (l of links(); track l.key) {
                          <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                          </a>
                        }
                      </div>
                    }
                  </div>

                  @if (heroSplit()) {
                    <figure class="fl-hero-art">
                      @if (c.hero(section).photoUrl) {
                        <img [src]="resolveMediaUrl(c.hero(section).photoUrl)"
                             [alt]="'Portrait of ' + (c.hero(section).headline || portfolio().username)"
                             width="460" height="520" loading="eager" pfImg="avatar" [pfImgName]="c.hero(section).headline || portfolio().username">
                      } @else {
                        <span class="fl-art-empty" aria-hidden="true">{{ initials(c.hero(section).headline || portfolio().username) }}</span>
                      }
                    </figure>
                  }
                </div>
              }

              <!-- ── About ────────────────────────────────────────────── -->
              @case ('about') {
                <div class="fl-head">
                  <p class="fl-eyebrow">About</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'A bit about how I work' }}</h2>
                </div>
                <div class="fl-about">
                  @if (c.about(section).body) { <div class="fl-prose">{{ c.about(section).body }}</div> }
                  @if (c.about(section).imageUrl) {
                    <figure class="fl-about-art">
                      <img [src]="resolveMediaUrl(c.about(section).imageUrl)" alt="" width="420" height="480" loading="lazy" pfImg="cover">
                    </figure>
                  }
                </div>
                @if (c.about(section).highlights.length) {
                  <div class="fl-badges">
                    @for (h of c.about(section).highlights; track hi; let hi = $index) {
                      <div class="fl-badge" [appReveal]="hi * 60">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
                        {{ h }}
                      </div>
                    }
                  </div>
                }
              }

              <!-- ── Services: priced cards ──────────────────────────── -->
              @case ('services') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Services</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'How I can help' }}</h2>
                </div>
                <div class="fl-services">
                  @for (s of c.services(section).items; track si; let si = $index) {
                    <article class="fl-service" [appReveal]="si * 70">
                      <h3 class="fl-h3">{{ s.title }}</h3>
                      @if (s.description) { <p class="fl-body">{{ s.description }}</p> }
                      @if (s.bullets.length) {
                        <ul class="fl-check">
                          @for (b of s.bullets; track $index) {
                            <li>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
                              {{ b }}
                            </li>
                          }
                        </ul>
                      }
                      <div class="fl-service-foot">
                        @if (s.priceFrom) { <p class="fl-price">{{ s.priceFrom }}</p> }
                        @if (contactHref()) {
                          <a [pfAnchor]="contactHref()" class="fl-service-cta">Enquire<span aria-hidden="true">→</span></a>
                        }
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Projects: numbered case studies ─────────────────── -->
              @case ('projects') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Case Studies</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Selected client work' }}</h2>
                </div>
                <div class="fl-cases">
                  @for (p of c.projects(section).items; track pi; let pi = $index) {
                    <article class="fl-case" [appReveal]="0">
                      <a class="fl-case-art" [pfAnchor]="normalizeUrl(p.url || p.githubUrl)"
                         [attr.target]="p.url || p.githubUrl ? '_blank' : null"
                         [attr.tabindex]="p.url || p.githubUrl ? null : -1" rel="noopener">
                        @if (p.imageUrl) {
                          <img [src]="resolveMediaUrl(p.imageUrl)" [alt]="'Case study image for ' + p.title" loading="lazy" width="640" height="440" pfImg="cover">
                        } @else {
                          <span class="fl-art-empty fl-art-empty-sm" aria-hidden="true">{{ pad2(pi) }}</span>
                        }
                      </a>
                      <div class="fl-case-body">
                        <p class="fl-case-no"><span aria-hidden="true">{{ pad2(pi) }}</span>@if (p.year) { <em>{{ p.year }}</em> }</p>
                        <h3 class="fl-h3">{{ p.title }}</h3>
                        @if (p.role) { <p class="fl-case-role">{{ p.role }}</p> }
                        @if (p.description) { <p class="fl-body">{{ p.description }}</p> }
                        @if (p.outcome) {
                          <p class="fl-result">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 17l6-6 4 4 7-7M14 8h7v7"/></svg>
                            {{ p.outcome }}
                          </p>
                        }
                        @if (p.tags.length) {
                          <p class="fl-tags">
                            @for (t of p.tags; track $index) { <span>{{ t }}</span> }
                          </p>
                        }
                        @if (p.url || p.githubUrl) {
                          <p class="fl-case-links">
                            @if (p.url) { <a [href]="normalizeUrl(p.url)" target="_blank" rel="noopener">View case study<span aria-hidden="true">→</span></a> }
                            @if (p.githubUrl) { <a [href]="normalizeUrl(p.githubUrl)" target="_blank" rel="noopener">Source<span aria-hidden="true">→</span></a> }
                          </p>
                        }
                      </div>
                    </article>
                  }
                </div>
              }

              <!-- ── Testimonials ─────────────────────────────────────── -->
              @case ('testimonials') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Testimonials</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'What clients say' }}</h2>
                </div>
                <div class="fl-quotes">
                  @for (t of c.testimonials(section).items; track ti; let ti = $index) {
                    <figure class="fl-quote" [appReveal]="ti * 70">
                      <svg class="fl-quote-mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M9 7H5a3 3 0 00-3 3v7h7v-7H6a3 3 0 013-3zm12 0h-4a3 3 0 00-3 3v7h7v-7h-3a3 3 0 013-3z"/></svg>
                      <blockquote>{{ t.quote }}</blockquote>
                      <figcaption>
                        @if (t.avatarUrl) {
                          <img [src]="resolveMediaUrl(t.avatarUrl)" [alt]="t.author" width="46" height="46" loading="lazy" pfImg="avatar" [pfImgName]="t.author">
                        } @else {
                          <span class="fl-quote-initials" aria-hidden="true">{{ initials(t.author) }}</span>
                        }
                        <span><strong>{{ t.author }}</strong>@if (t.role) { <em>{{ t.role }}</em> }</span>
                      </figcaption>
                    </figure>
                  }
                </div>
              }

              <!-- ── Skills ───────────────────────────────────────────── -->
              @case ('skills') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Expertise</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Tools &amp; capabilities' }}</h2>
                </div>
                <div class="fl-skills">
                  @for (g of c.skills(section).groups; track g.id) {
                    @if (g.items.length) {
                      <div class="fl-skillcard">
                        <p class="fl-skillcard-name">{{ g.label }}</p>
                        <div class="fl-tags">
                          @for (item of g.items; track $index) { <span>{{ item.name }}</span> }
                        </div>
                      </div>
                    }
                  }
                </div>
              }

              <!-- ── Experience ───────────────────────────────────────── -->
              @case ('experience') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Experience</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Where I've worked' }}</h2>
                </div>
                <div class="fl-timeline">
                  @for (item of c.experience(section).items; track item.id) {
                    <article class="fl-tl-item">
                      <span class="fl-tl-dot" aria-hidden="true"></span>
                      <p class="fl-tl-when">{{ dateRange(item.startDate, item.endDate, item.current) }}</p>
                      <h3 class="fl-h3">{{ item.role }}</h3>
                      <p class="fl-case-role">{{ item.company }}@if (item.location) {<span class="fl-sep">·</span>{{ item.location }}}</p>
                      @if (item.bullets.length) {
                        <ul class="fl-check">
                          @for (b of item.bullets; track $index) {
                            <li><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>{{ b }}</li>
                          }
                        </ul>
                      }
                    </article>
                  }
                </div>
              }

              <!-- ── Education ────────────────────────────────────────── -->
              @case ('education') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Education</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Background' }}</h2>
                </div>
                <div class="fl-cards">
                  @for (e of c.education(section).items; track $index) {
                    <div class="fl-card">
                      <p class="fl-card-when">{{ dateRange(e.startDate, e.endDate, false) }}</p>
                      <h3 class="fl-h3">{{ e.degree }}@if (e.field) {<span>, {{ e.field }}</span>}</h3>
                      <p class="fl-case-role">{{ e.institution }}@if (e.grade) {<span class="fl-sep">·</span>{{ e.grade }}}</p>
                    </div>
                  }
                </div>
              }

              <!-- ── Achievements ─────────────────────────────────────── -->
              @case ('achievements') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Awards</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Recognition' }}</h2>
                </div>
                <div class="fl-cards">
                  @for (a of c.achievements(section).items; track $index) {
                    <div class="fl-card">
                      @if (a.date) { <p class="fl-card-when">{{ a.date }}</p> }
                      <h3 class="fl-h3">{{ a.title }}</h3>
                      @if (a.issuer) { <p class="fl-case-role">{{ a.issuer }}</p> }
                      @if (a.description) { <p class="fl-body">{{ a.description }}</p> }
                    </div>
                  }
                </div>
              }

              <!-- ── Certifications ───────────────────────────────────── -->
              @case ('certifications') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Certifications</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Credentials' }}</h2>
                </div>
                <div class="fl-cards">
                  @for (cert of c.certifications(section).items; track $index) {
                    <div class="fl-card">
                      @if (cert.issueDate) { <p class="fl-card-when">{{ cert.issueDate }}</p> }
                      <h3 class="fl-h3">{{ cert.name }}</h3>
                      <p class="fl-case-role">{{ cert.issuer }}</p>
                      @if (cert.credentialUrl) {
                        <p class="fl-case-links"><a [href]="normalizeUrl(cert.credentialUrl)" target="_blank" rel="noopener">Verify<span aria-hidden="true">→</span></a></p>
                      }
                    </div>
                  }
                </div>
              }

              <!-- ── Resume ───────────────────────────────────────────── -->
              @case ('resume') {
                <div class="fl-resume">
                  <div>
                    <p class="fl-eyebrow">Resume</p>
                    @if (c.resume(section).description) { <p class="fl-body">{{ c.resume(section).description }}</p> }
                  </div>
                  <a class="fl-btn" [href]="resumeHref(section)" target="_blank" rel="noopener">
                    {{ c.resume(section).buttonLabel || 'Download CV' }}
                  </a>
                </div>
              }

              <!-- ── Blog ─────────────────────────────────────────────── -->
              @case ('blog') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Articles</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Writing &amp; insights' }}</h2>
                </div>
                <div class="fl-cards">
                  @for (post of c.blog(section).items; track $index) {
                    <a class="fl-card fl-card-link" [pfAnchor]="normalizeUrl(post.url)" target="_blank" rel="noopener">
                      @if (post.coverUrl) {
                        <img class="fl-post-cover" [src]="resolveMediaUrl(post.coverUrl)" [alt]="post.title" width="420" height="236" loading="lazy" pfImg="cover">
                      }
                      @if (post.date) { <p class="fl-card-when">{{ post.date }}</p> }
                      <h3 class="fl-h3">{{ post.title }}</h3>
                      @if (post.excerpt) { <p class="fl-body">{{ post.excerpt }}</p> }
                    </a>
                  }
                </div>
              }

              <!-- ── Custom ───────────────────────────────────────────── -->
              @case ('custom') {
                <div class="fl-head">
                  <p class="fl-eyebrow">More</p>
                </div>
                @if (c.custom(section).body) { <div class="fl-prose">{{ c.custom(section).body }}</div> }
                @if (c.custom(section).items.length) {
                  <div class="fl-cards" [class.fl-stats]="c.custom(section).layout === 'stats'">
                    @for (item of c.custom(section).items; track $index) {
                      <div class="fl-card">
                        <h3 class="fl-h3">{{ item.title }}</h3>
                        @if (item.description) { <p class="fl-body">{{ item.description }}</p> }
                      </div>
                    }
                  </div>
                }
              }

              <!-- ── Social ───────────────────────────────────────────── -->
              @case ('social') {
                <div class="fl-head">
                  <p class="fl-eyebrow">Follow</p>
                  <h2 class="fl-h2">{{ customHeading(section) || 'Find me online' }}</h2>
                </div>
                <div class="fl-cards">
                  @for (l of links(); track l.key) {
                    <a class="fl-card fl-card-link fl-sociallink" [href]="l.url" target="_blank" rel="noopener me">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                      <span class="fl-h3">{{ l.label }}</span>
                    </a>
                  }
                </div>
              }

              <!-- ── Contact ──────────────────────────────────────────── -->
              @case ('contact') {
                <div id="contact" class="fl-contact-band">
                  <div class="fl-head fl-head-center">
                    <p class="fl-eyebrow">Contact</p>
                    <h2 class="fl-h2">{{ c.contact(section).intro || 'Let\\'s build something together' }}</h2>
                  </div>

                  <div class="fl-contact">
                    <div class="fl-contact-ways">
                      @if (c.contact(section).showEmail && portfolio().email) {
                        <a class="fl-way" [href]="'mailto:' + portfolio().email">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>
                          <span><em>Email</em><strong>{{ portfolio().email }}</strong></span>
                        </a>
                      }
                      @if (c.contact(section).showPhone && portfolio().phone) {
                        <a class="fl-way" [href]="normalizeUrl(portfolio().phone)">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a12 12 0 006 6L16 13l5 2v4a2 2 0 01-2 2A16 16 0 013 5a2 2 0 012-2z"/></svg>
                          <span><em>Phone</em><strong>{{ portfolio().phone }}</strong></span>
                        </a>
                      }
                      @if (wa(section)) {
                        <a class="fl-way" [href]="wa(section)" target="_blank" rel="noopener">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 01-12.6 7.4L3 21l2.2-5.2A8.5 8.5 0 1121 11.5z"/></svg>
                          <span><em>WhatsApp</em><strong>Send a message</strong></span>
                        </a>
                      }
                      @if (c.contact(section).showLocation && portfolio().location) {
                        <div class="fl-way">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 21s7-5.7 7-11a7 7 0 10-14 0c0 5.3 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>
                          <span><em>Based in</em><strong>{{ portfolio().location }}</strong></span>
                        </div>
                      }
                    </div>

                    @if (c.contact(section).showForm) {
                      <div class="fl-formcard">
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
    .fl-root section[id] { scroll-margin-top: 5rem; }
    .fl-root[data-pf-nav-hidden] section[id] { scroll-margin-top: 0; }

    /* An anchor whose destination is empty renders with no href at all (see
       PortfolioAnchorDirective) — make sure it also stops *looking* clickable. */
    .fl-root a:not([href]) { cursor: default; }

    .fl-root {
      background: var(--pf-bg);
      color: var(--pf-text);
      font-family: var(--pf-font-body);
      font-size: var(--pf-body);
      line-height: 1.65;
      min-height: 100%;
      overflow-x: hidden;
    }
    .fl-wrap { max-width: var(--pf-max-w); margin-inline: auto; padding-inline: 1.25rem; }
    @media (min-width: 640px) { .fl-wrap { padding-inline: 2rem; } }

    /* ── Hero ── */
    .fl-hero { text-align: center; }
    .fl-hero-split { text-align: left; display: grid; gap: 2.5rem; align-items: center; }
    @media (min-width: 920px) { .fl-hero-split { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 4rem; } }
    .fl-hero .fl-actions, .fl-hero .fl-social { justify-content: center; }
    .fl-hero-split .fl-actions, .fl-hero-split .fl-social { justify-content: flex-start; }
    .fl-hero .fl-pitch { margin-inline: auto; }
    .fl-hero-split .fl-pitch { margin-inline: 0; }

    .fl-pill {
      display: inline-flex; align-items: center; gap: .55rem;
      font-size: .8rem; font-weight: 600; color: var(--pf-accent);
      padding: .4rem .9rem .4rem .55rem; border-radius: var(--pf-radius-pill);
      background: var(--pf-accent-soft); border: 1px solid var(--pf-accent-line);
      margin-bottom: 1.5rem;
    }
    .fl-pulse { position: relative; width: 9px; height: 9px; display: inline-block; }
    .fl-pulse i {
      position: absolute; inset: 0; border-radius: 999px; background: currentColor;
    }
    .fl-pulse::after {
      content: ''; position: absolute; inset: -4px; border-radius: 999px;
      border: 1px solid currentColor; opacity: .5;
      animation: fl-ping 2s cubic-bezier(0,0,.2,1) infinite;
    }
    @keyframes fl-ping { 0% { transform: scale(.7); opacity: .7; } 70%, 100% { transform: scale(1.5); opacity: 0; } }
    @media (prefers-reduced-motion: reduce) { .fl-pulse::after { animation: none; } }

    .fl-avatar-lg {
      width: 104px; height: 104px; border-radius: 999px; object-fit: cover;
      margin: 0 auto 1.75rem; display: block;
      box-shadow: 0 0 0 4px var(--pf-bg), 0 0 0 6px var(--pf-accent-line);
    }
    .fl-name {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h1); font-weight: 700;
      letter-spacing: -.035em; line-height: 1.04;
      color: var(--pf-heading); text-wrap: balance;
    }
    .fl-pitch {
      margin-top: 1.25rem; max-width: 44ch;
      font-size: var(--pf-lead); line-height: 1.6; color: var(--pf-muted);
    }
    .fl-where {
      margin-top: 1rem; display: inline-flex; align-items: center; gap: .4rem;
      font-size: .88rem; color: var(--pf-muted);
    }
    .fl-where svg { width: 15px; height: 15px; }

    .fl-hero-art { margin: 0; }
    .fl-hero-art img {
      width: 100%; aspect-ratio: 4 / 5; object-fit: cover; display: block;
      border-radius: var(--pf-radius-lg); box-shadow: var(--pf-shadow);
    }
    .fl-art-empty {
      display: grid; place-items: center; aspect-ratio: 4 / 5;
      background: var(--pf-accent-soft); border-radius: var(--pf-radius-lg);
      font-family: var(--pf-font-head); font-weight: 700; letter-spacing: -.03em;
      font-size: clamp(2.5rem, 9vw, 5rem); color: var(--pf-accent);
    }
    .fl-art-empty-sm { aspect-ratio: 3 / 2; font-size: clamp(2rem, 6vw, 3.2rem); }

    /* ── Buttons ── */
    .fl-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-top: 2.25rem; }
    .fl-btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .9rem 1.7rem; font-size: .95rem; font-weight: 650;
      border-radius: var(--pf-radius-pill);
      background: var(--pf-btn-bg); color: var(--pf-btn-fg);
      border: 1px solid var(--pf-btn-border);
      box-shadow: 0 8px 20px -12px var(--pf-accent);
      transition: transform .18s ease, opacity .18s ease;
    }
    .fl-btn:hover { transform: translateY(-2px); opacity: .94; }
    .fl-btn-soft {
      display: inline-flex; align-items: center; justify-content: center;
      padding: .9rem 1.7rem; font-size: .95rem; font-weight: 650;
      border-radius: var(--pf-radius-pill);
      background: var(--pf-surface); color: var(--pf-heading);
      border: 1px solid var(--pf-border);
      transition: border-color .18s ease;
    }
    .fl-btn-soft:hover { border-color: var(--pf-accent); }

    .fl-social { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1.75rem; }
    .fl-social a {
      width: 40px; height: 40px; display: inline-flex; align-items: center; justify-content: center;
      border-radius: var(--pf-radius-pill); background: var(--pf-surface);
      border: 1px solid var(--pf-border); color: var(--pf-text); transition: all .15s ease;
    }
    .fl-social svg { width: 17px; height: 17px; }
    .fl-social a:hover { color: var(--pf-accent); border-color: var(--pf-accent); transform: translateY(-2px); }

    /* ── Section heads ── */
    .fl-head { margin-bottom: clamp(2rem, 4vw, 3rem); max-width: 46rem; }
    .fl-head-center { margin-inline: auto; text-align: center; }
    .fl-eyebrow {
      font-size: .74rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase;
      color: var(--pf-accent); margin-bottom: .7rem;
    }
    .fl-h2 {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h2); font-weight: 700;
      letter-spacing: -.03em; line-height: 1.15; color: var(--pf-heading);
      text-wrap: balance;
    }
    .fl-h3 {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h3); font-weight: 650; line-height: 1.3;
      color: var(--pf-heading); letter-spacing: -.018em;
    }
    .fl-body { margin-top: .65rem; font-size: .95rem; color: var(--pf-muted); line-height: 1.68; }
    .fl-prose { white-space: pre-line; font-size: var(--pf-lead); line-height: 1.7; color: var(--pf-text); max-width: 62ch; }
    .fl-sep { padding-inline: .45rem; opacity: .5; }
    .fl-case-role { margin-top: .3rem; font-size: .88rem; font-weight: 500; color: var(--pf-accent); }

    /* ── About ── */
    .fl-about { display: grid; gap: 2.5rem; }
    @media (min-width: 900px) { .fl-about { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 3.5rem; align-items: start; } }
    .fl-about-art { margin: 0; }
    .fl-about-art img { width: 100%; aspect-ratio: 4/5; object-fit: cover; border-radius: var(--pf-radius-lg); display: block; }
    .fl-badges { margin-top: 2.25rem; display: flex; flex-wrap: wrap; gap: .6rem; }
    .fl-badge {
      display: inline-flex; align-items: center; gap: .5rem;
      padding: .55rem 1rem; font-size: .88rem; font-weight: 550;
      border-radius: var(--pf-radius-pill); background: var(--pf-surface);
      border: 1px solid var(--pf-border); color: var(--pf-heading);
    }
    .fl-badge svg { width: 15px; height: 15px; color: var(--pf-accent); flex-shrink: 0; }

    /* ── Services ── */
    .fl-services { display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
    .fl-service {
      display: flex; flex-direction: column;
      padding: clamp(1.5rem, 3vw, 2rem);
      border-radius: var(--pf-radius-lg); background: var(--pf-surface);
      border: 1px solid var(--pf-border);
      transition: transform .2s ease, border-color .2s ease;
    }
    .fl-service:hover { transform: translateY(-3px); border-color: var(--pf-accent-line); }
    .fl-service-foot {
      margin-top: auto; padding-top: 1.5rem; display: flex; align-items: center;
      justify-content: space-between; gap: 1rem; flex-wrap: wrap;
    }
    .fl-price { font-family: var(--pf-font-head); font-size: 1.1rem; font-weight: 700; color: var(--pf-heading); }
    .fl-service-cta {
      display: inline-flex; align-items: center; gap: .35rem; min-height: 24px;
      font-size: .86rem; font-weight: 650; color: var(--pf-accent);
      transition: gap .15s ease;
    }
    .fl-service-cta:hover { gap: .6rem; }
    .fl-check { margin-top: 1rem; display: grid; gap: .5rem; }
    .fl-check li { display: flex; gap: .55rem; font-size: .91rem; color: var(--pf-text); line-height: 1.55; }
    .fl-check svg { width: 15px; height: 15px; color: var(--pf-accent); flex-shrink: 0; margin-top: .25em; }

    /* ── Case studies ── */
    .fl-cases { display: grid; gap: clamp(2rem, 4vw, 3.5rem); }
    .fl-case { display: grid; gap: 1.5rem; align-items: center; }
    @media (min-width: 880px) { .fl-case { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 3rem; } }
    .fl-case-art { display: block; overflow: hidden; border-radius: var(--pf-radius-lg); background: var(--pf-surface); }
    .fl-case-art img { width: 100%; aspect-ratio: 3 / 2; object-fit: cover; display: block; transition: transform .5s ease; }
    .fl-case-art:hover img { transform: scale(1.04); }
    .fl-case-body { min-width: 0; }
    .fl-case-no { display: flex; align-items: center; gap: .75rem; margin-bottom: .6rem; }
    .fl-case-no span {
      font-size: .74rem; font-weight: 800; letter-spacing: .1em; color: var(--pf-accent);
      padding: .2rem .5rem; border-radius: var(--pf-radius-sm); background: var(--pf-accent-soft);
    }
    .fl-case-no em { font-style: normal; font-size: .78rem; color: var(--pf-muted); }
    .fl-result {
      margin-top: 1rem; display: inline-flex; align-items: flex-start; gap: .5rem;
      font-size: .9rem; font-weight: 600; color: var(--pf-heading);
      padding: .6rem .9rem; border-radius: var(--pf-radius);
      background: var(--pf-accent-soft); border: 1px solid var(--pf-accent-line);
    }
    .fl-result svg { width: 16px; height: 16px; color: var(--pf-accent); flex-shrink: 0; margin-top: .15em; }
    .fl-tags { margin-top: 1rem; display: flex; flex-wrap: wrap; gap: .4rem; }
    .fl-tags span {
      font-size: .78rem; font-weight: 550; padding: .28rem .65rem;
      border-radius: var(--pf-radius-pill); background: var(--pf-surface-2); color: var(--pf-text);
    }
    .fl-case-links { margin-top: 1.25rem; display: flex; flex-wrap: wrap; gap: 1.25rem; }
    .fl-case-links a {
      display: inline-flex; align-items: center; gap: .4rem; min-height: 24px;
      font-size: .88rem; font-weight: 650; color: var(--pf-accent); transition: gap .15s ease;
    }
    .fl-case-links a:hover { gap: .7rem; }

    /* ── Quotes ── */
    .fl-quotes { display: grid; gap: 1.25rem; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); }
    .fl-quote {
      margin: 0; padding: clamp(1.5rem, 3vw, 2rem);
      border-radius: var(--pf-radius-lg); background: var(--pf-surface);
      border: 1px solid var(--pf-border);
    }
    .fl-quote-mark { width: 26px; height: 26px; color: var(--pf-accent); opacity: .5; margin-bottom: .9rem; }
    .fl-quote blockquote { font-size: 1rem; line-height: 1.65; color: var(--pf-text); }
    .fl-quote figcaption { margin-top: 1.4rem; display: flex; align-items: center; gap: .75rem; }
    .fl-quote figcaption img { width: 44px; height: 44px; border-radius: 999px; object-fit: cover; }
    .fl-quote-initials {
      width: 44px; height: 44px; border-radius: 999px; display: grid; place-items: center;
      background: var(--pf-accent-soft); color: var(--pf-accent); font-weight: 700; font-size: .9rem;
    }
    .fl-quote figcaption strong { display: block; font-size: .92rem; font-weight: 650; color: var(--pf-heading); }
    .fl-quote figcaption em { display: block; font-size: .82rem; font-style: normal; color: var(--pf-muted); }

    /* ── Skills ── */
    .fl-skills { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); }
    .fl-skillcard { padding: 1.5rem; border-radius: var(--pf-radius-lg); background: var(--pf-surface); border: 1px solid var(--pf-border); }
    .fl-skillcard-name { font-size: .8rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--pf-muted); margin-bottom: .9rem; }
    .fl-skillcard .fl-tags { margin-top: 0; }

    /* ── Timeline ── */
    .fl-timeline { position: relative; padding-left: 1.9rem; }
    .fl-timeline::before { content: ''; position: absolute; left: 5px; top: .5rem; bottom: .5rem; width: 2px; background: var(--pf-border); }
    .fl-tl-item { position: relative; padding-block: 1.5rem; }
    .fl-tl-item:first-child { padding-top: 0; }
    .fl-tl-dot {
      position: absolute; left: -1.9rem; top: 1.75rem; width: 12px; height: 12px;
      border-radius: 999px; background: var(--pf-accent);
      box-shadow: 0 0 0 4px var(--pf-bg);
    }
    .fl-tl-item:first-child .fl-tl-dot { top: .25rem; }
    .fl-tl-when { font-size: .78rem; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: var(--pf-muted); margin-bottom: .45rem; }

    /* ── Cards ── */
    .fl-cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); }
    .fl-card { padding: 1.5rem; border-radius: var(--pf-radius-lg); background: var(--pf-surface); border: 1px solid var(--pf-border); }
    .fl-card-link { display: block; transition: transform .2s ease, border-color .2s ease; }
    .fl-card-link:hover { transform: translateY(-3px); border-color: var(--pf-accent-line); }
    .fl-card-when { font-size: .76rem; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: var(--pf-muted); margin-bottom: .5rem; }
    .fl-post-cover { width: 100%; aspect-ratio: 16/9; object-fit: cover; border-radius: var(--pf-radius); margin-bottom: 1rem; display: block; }
    .fl-stats .fl-h3 { font-size: clamp(1.8rem, 1.2rem + 2.2vw, 2.6rem); color: var(--pf-accent); letter-spacing: -.035em; }
    .fl-sociallink { display: flex; align-items: center; gap: .75rem; }
    .fl-sociallink svg { width: 20px; height: 20px; color: var(--pf-accent); flex-shrink: 0; }

    /* ── Resume band ── */
    .fl-resume {
      display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.75rem;
      padding: clamp(1.75rem, 4vw, 2.75rem); border-radius: var(--pf-radius-lg);
      background: var(--pf-accent-soft); border: 1px solid var(--pf-accent-line);
    }
    .fl-resume .fl-eyebrow { margin-bottom: .4rem; }

    /* ── Contact band ── */
    .fl-contact-band { }
    .fl-contact { display: grid; gap: 1.5rem; }
    @media (min-width: 920px) { .fl-contact { grid-template-columns: minmax(0, .85fr) minmax(0, 1.3fr); gap: 2.5rem; align-items: start; } }
    .fl-contact-ways { display: grid; gap: .75rem; align-content: start; }
    .fl-way {
      display: flex; align-items: center; gap: .9rem;
      padding: 1rem 1.15rem; border-radius: var(--pf-radius-lg);
      background: var(--pf-surface); border: 1px solid var(--pf-border);
      transition: border-color .15s ease;
    }
    a.fl-way:hover { border-color: var(--pf-accent); }
    .fl-way svg { width: 20px; height: 20px; color: var(--pf-accent); flex-shrink: 0; }
    .fl-way em { display: block; font-style: normal; font-size: .72rem; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--pf-muted); }
    .fl-way strong { display: block; margin-top: .2rem; font-size: .94rem; font-weight: 600; color: var(--pf-heading); word-break: break-word; }
    .fl-formcard {
      padding: clamp(1.4rem, 3vw, 2rem); border-radius: var(--pf-radius-lg);
      background: var(--pf-surface); border: 1px solid var(--pf-border);
    }
  `],
})
export class FreelanceThemeComponent {
  readonly portfolio = input.required<PortfolioData>();
  readonly live = input(false);

  readonly c = cfg;
  readonly normalizeUrl = normalizeUrl;
  readonly hasUrl = hasUrl;
  readonly customHeading = customHeading;
  readonly resolveMediaUrl = resolveMediaUrl;
  readonly initials = initials;
  readonly heading = headingFor;
  readonly dateRange = formatDateRange;

  readonly sections = computed(() => publishedSections(this.portfolio()));
  readonly links = computed(() => socialLinks(this.portfolio()));
  /** Empty when there is no live contact section, which hides the nav CTA. */
  readonly contactHref = computed(() => contactAnchor(this.portfolio()));
  /** Centred is this template's signature; `split` is the opt-in alternative. */
  readonly heroSplit = computed(() => this.portfolio().theme.heroLayout === 'split');

  pad(section: PortfolioSection): string { return blockPadding(section.style?.padding); }
  bg(section: PortfolioSection): string | null { return blockBackground(section.style?.background); }

  pad2(index: number): string { return String(index + 1).padStart(2, '0'); }

  wa(section: PortfolioSection): string { return whatsappLink(cfg.contact(section).whatsapp); }

  resumeHref(section: PortfolioSection): string {
    const r = cfg.resume(section);
    return r.fileUrl ? resolveMediaUrl(r.fileUrl) : `/r/${r.resumeId}`;
  }
}
