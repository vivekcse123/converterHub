import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { PortfolioData, getDisplayName, getTagline } from '../../models/portfolio.model';
import { navTargets, normalizeUrl, socialLinks } from './theme-helpers';
import { PortfolioAnchorDirective } from './portfolio-anchor.directive';

/**
 * The published site's own footer, driven by `theme.footerStyle`.
 *
 * Shared across templates because a footer is genuinely the same primitive
 * everywhere — the three variants differ in content density, not in skin, and
 * all of them take their colour and radius from the `--pf-*` tokens.
 *
 * This is the portfolio's footer. The small "Built with ApnaConverter" credit
 * is rendered separately by the public page wrapper so it can't be mistaken for
 * part of the customer's own design.
 */
@Component({
  selector: 'app-site-footer',
  standalone: true,
  imports: [PortfolioAnchorDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @switch (variant()) {

      @case ('cta') {
        <footer class="pf-foot pf-foot-cta">
          <div class="pf-foot-wrap text-center">
            <p class="pf-kicker">{{ tagline() || 'Let\\'s work together' }}</p>
            <h2 class="pf-cta-title">Have a project in mind?</h2>
            @if (email()) {
              <a [href]="'mailto:' + email()" class="pf-cta-mail">{{ email() }}</a>
            }
            @if (links().length) {
              <div class="pf-foot-social justify-center mt-7">
                @for (l of links(); track l.key) {
                  <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label" class="pf-social-dot">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                  </a>
                }
              </div>
            }
            <p class="pf-foot-legal mt-9">© {{ year }} {{ name() }}</p>
          </div>
        </footer>
      }

      @case ('detailed') {
        <footer class="pf-foot">
          <div class="pf-foot-wrap grid gap-10 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <div>
              <p class="pf-foot-name">{{ name() }}</p>
              @if (tagline()) { <p class="pf-foot-tag">{{ tagline() }}</p> }
              @if (links().length) {
                <div class="pf-foot-social mt-5">
                  @for (l of links(); track l.key) {
                    <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label" class="pf-social-dot">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                    </a>
                  }
                </div>
              }
            </div>

            @if (targets().length) {
              <nav aria-label="Footer">
                <p class="pf-foot-head">Sections</p>
                <ul class="pf-foot-list">
                  @for (t of targets(); track t.id) {
                    <li><a [pfAnchor]="'#' + t.id">{{ t.label }}</a></li>
                  }
                </ul>
              </nav>
            }

            <div>
              <p class="pf-foot-head">Get in touch</p>
              <ul class="pf-foot-list">
                @if (email()) { <li><a [href]="'mailto:' + email()">{{ email() }}</a></li> }
                @if (phone()) { <li><a [href]="normalizeUrl(phone())">{{ phone() }}</a></li> }
                @if (location()) { <li><span>{{ location() }}</span></li> }
              </ul>
            </div>
          </div>
          <div class="pf-foot-wrap pf-foot-base">
            <p class="pf-foot-legal">© {{ year }} {{ name() }}. All rights reserved.</p>
          </div>
        </footer>
      }

      @default {
        <footer class="pf-foot">
          <div class="pf-foot-wrap flex flex-col sm:flex-row items-center justify-between gap-4">
            <p class="pf-foot-legal">© {{ year }} {{ name() }}</p>
            @if (links().length) {
              <div class="pf-foot-social">
                @for (l of links(); track l.key) {
                  <a [href]="l.url" target="_blank" rel="noopener me" [attr.aria-label]="l.label" class="pf-social-dot">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path [attr.d]="l.icon"/></svg>
                  </a>
                }
              </div>
            }
          </div>
        </footer>
      }
    }
  `,
  styles: [`
    .pf-foot {
      border-top: 1px solid var(--pf-border);
      background: var(--pf-surface);
      color: var(--pf-text);
      padding-block: clamp(2.5rem, 5vw, 4rem);
    }
    .pf-foot-cta {
      background: var(--pf-accent-soft);
      border-top-color: var(--pf-accent-line);
      padding-block: clamp(3.5rem, 7vw, 6rem);
    }
    .pf-foot-wrap {
      max-width: var(--pf-max-w);
      margin-inline: auto;
      padding-inline: 1.25rem;
    }
    @media (min-width: 640px) { .pf-foot-wrap { padding-inline: 2rem; } }

    .pf-kicker {
      font-size: .72rem; font-weight: 700; letter-spacing: .16em;
      text-transform: uppercase; color: var(--pf-accent);
    }
    .pf-cta-title {
      font-family: var(--pf-font-head);
      font-size: var(--pf-h2);
      line-height: 1.12;
      color: var(--pf-heading);
      margin-top: .75rem;
    }
    .pf-cta-mail {
      display: inline-block; margin-top: 1.25rem;
      font-size: clamp(1rem, .8rem + .8vw, 1.35rem);
      font-weight: 600; color: var(--pf-heading);
      border-bottom: 2px solid var(--pf-accent);
      padding-bottom: 2px; word-break: break-word;
    }
    .pf-foot-name { font-family: var(--pf-font-head); font-weight: 600; font-size: 1.1rem; color: var(--pf-heading); }
    .pf-foot-tag { margin-top: .4rem; font-size: .92rem; color: var(--pf-muted); max-width: 32ch; }
    .pf-foot-head {
      font-size: .72rem; font-weight: 700; letter-spacing: .14em;
      text-transform: uppercase; color: var(--pf-muted); margin-bottom: .85rem;
    }
    .pf-foot-list { display: grid; gap: .6rem; font-size: .92rem; }
    .pf-foot-list a {
      display: inline-flex; align-items: center; min-height: 24px;
      color: var(--pf-text); opacity: .8; transition: opacity .15s ease; word-break: break-word;
    }
    .pf-foot-list a:hover { opacity: 1; color: var(--pf-accent); }
    .pf-foot-list span { color: var(--pf-muted); }
    .pf-foot-base { margin-top: 2.5rem; padding-top: 1.5rem; border-top: 1px solid var(--pf-border); }
    .pf-foot-legal { font-size: .8rem; color: var(--pf-muted); }
    .pf-foot-social { display: flex; flex-wrap: wrap; gap: .5rem; }
    .pf-social-dot {
      width: 38px; height: 38px; display: inline-flex; align-items: center; justify-content: center;
      border: 1px solid var(--pf-border); border-radius: var(--pf-radius-pill);
      color: var(--pf-text); transition: all .15s ease;
    }
    .pf-social-dot svg { width: 17px; height: 17px; }
    .pf-social-dot:hover { color: var(--pf-accent); border-color: var(--pf-accent); }
  `],
})
export class SiteFooterComponent {
  readonly portfolio = input.required<PortfolioData>();

  readonly year = new Date().getFullYear();
  readonly normalizeUrl = normalizeUrl;

  readonly variant = computed(() => this.portfolio().theme.footerStyle ?? 'minimal');
  readonly name = computed(() => getDisplayName(this.portfolio()));
  readonly tagline = computed(() => getTagline(this.portfolio()));
  readonly email = computed(() => this.portfolio().email ?? '');
  readonly phone = computed(() => this.portfolio().phone ?? '');
  readonly location = computed(() => this.portfolio().location ?? '');
  readonly links = computed(() => socialLinks(this.portfolio()));
  readonly targets = computed(() => navTargets(this.portfolio()));
}
