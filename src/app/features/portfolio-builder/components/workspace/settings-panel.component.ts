import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { PANEL_STYLES, PanelScrollMemoryDirective } from './panel-scroll';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { PortfolioSocial, getDisplayName, getProfilePhoto } from '../../models/portfolio.model';
import { PfImageComponent, PfSwitchComponent, PfTextComponent, PfTextareaComponent } from '../fields/fields';

const SITE_ORIGIN = 'https://www.apnaconverter.com';

/**
 * Site-level settings: the public URL, the contact details templates read, the
 * social profiles, and the SEO metadata a published page emits.
 *
 * These live apart from section content because they are properties of the
 * *site*, not of any one block — the contact section renders the email stored
 * here, and changing it in one place changes it everywhere it appears.
 */
@Component({
  selector: 'app-portfolio-settings-panel',
  standalone: true,
  imports: [PfTextComponent, PfTextareaComponent, PfImageComponent, PfSwitchComponent, PanelScrollMemoryDirective,],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col flex-1 min-h-0', 'data-pf-pane': 'content' },
  template: `
    @if (store.portfolio(); as p) {
      <div class="flex flex-col flex-1 min-h-0">
        <div class="shrink-0 px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
          <h2 class="text-[15px] font-bold text-slate-800 dark:text-slate-100">Settings</h2>
          <p class="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">Your URL, contact details and SEO.</p>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll p-3.5 grid gap-5 content-start" pfScrollMemory="settings-panel">

          <!-- ── Public URL ── -->
          <section class="grid gap-2.5">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Portfolio URL</h3>
            <div>
              <div class="flex items-stretch rounded-lg border overflow-hidden"
                   [class]="urlBorderClass()">
                <span class="px-2.5 flex items-center text-[12px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 whitespace-nowrap">
                  /p/
                </span>
                <input class="flex-1 min-w-0 text-[13px] px-2.5 py-2 min-h-[36px] bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 outline-none"
                       [value]="p.username" placeholder="your-name" maxlength="50"
                       aria-label="Portfolio URL slug"
                       [attr.aria-invalid]="store.usernameStatus() === 'taken' || store.usernameStatus() === 'invalid'"
                       (input)="onUsername($event)">
              </div>
              <p class="mt-1.5 text-[11.5px]" [class]="urlHintClass()">{{ urlHint() }}</p>
              @if (p.username) {
                <div class="mt-2 flex items-center gap-1.5">
                  <code class="flex-1 min-w-0 truncate text-[11.5px] px-2 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{{ publicUrl() }}</code>
                  <button type="button" (click)="copyUrl()"
                          class="shrink-0 text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[30px] rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                    {{ copied() ? 'Copied' : 'Copy' }}
                  </button>
                </div>
              }
            </div>
          </section>

          <!-- ── Contact details ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Contact details</h3>
            <p class="-mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              Used by your contact section and the enquiry form.
            </p>
            <pf-text label="Email" type="email" [value]="p.email" [maxlength]="200"
                     placeholder="you@example.com"
                     (valueChange)="store.updateIdentityTyped({ email: $event })" />
            <pf-text label="Phone" type="tel" [value]="p.phone" [maxlength]="30"
                     placeholder="+91 98765 43210"
                     (valueChange)="store.updateIdentityTyped({ phone: $event })" />
            <pf-text label="Location" [value]="p.location" [maxlength]="100"
                     placeholder="Bengaluru, India"
                     (valueChange)="store.updateIdentityTyped({ location: $event })" />
          </section>

          <!-- ── Social profiles ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Social profiles</h3>
            @for (field of socialFields; track field.key) {
              <pf-text [label]="field.label" type="url" [value]="social(p.social, field.key)" [maxlength]="300"
                       [placeholder]="field.placeholder"
                       (valueChange)="setSocial(field.key, $event)" />
            }
          </section>

          <!-- ── SEO ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Search &amp; sharing</h3>
            <pf-text label="Page title" [value]="p.metaTitle" [maxlength]="70"
                     [placeholder]="defaultTitle()"
                     hint="Shown in search results and the browser tab. Around 60 characters reads best."
                     (valueChange)="store.updateIdentityTyped({ metaTitle: $event })" />
            <pf-textarea label="Meta description" [value]="p.metaDescription" [rows]="3" [maxlength]="160"
                         placeholder="A one-sentence summary of who you are and what you do."
                         hint="Search engines show roughly 155 characters."
                         (valueChange)="store.updateIdentityTyped({ metaDescription: $event })" />
            <pf-image label="Social sharing image" [value]="p.ogImageUrl" kind="cover"
                      hint="Shown when your link is shared. Falls back to your profile photo."
                      (valueChange)="store.updateIdentity({ ogImageUrl: $event })" />

            <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
              <pf-switch label="Hide from search engines"
                         hint="Your page stays reachable by link, but asks Google not to index it."
                         [checked]="!!p.noIndex"
                         (checkedChange)="store.updateIdentity({ noIndex: $event })" />
            </div>

            <!-- Honest preview of what a search result will look like -->
            <div class="p-3 rounded-xl border border-slate-200 dark:border-slate-800">
              <p class="text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Search preview</p>
              <p class="text-[12px] text-emerald-700 dark:text-emerald-400 truncate">{{ publicUrl() || 'apnaconverter.com/p/your-name' }}</p>
              <p class="text-[14px] font-medium text-primary-700 dark:text-primary-300 mt-0.5 line-clamp-2">
                {{ p.metaTitle || defaultTitle() }}
              </p>
              <p class="text-[12px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                {{ p.metaDescription || defaultDescription() }}
              </p>
            </div>
          </section>
        </div>
      </div>
    }
  `,
  styles: [PANEL_STYLES, `
    .pf-h {
      font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em;
    }
  `],
})
export class PortfolioSettingsPanelComponent {
  readonly store = inject(PortfolioStoreService);

  readonly copied = signal(false);

  readonly socialFields: { key: keyof PortfolioSocial; label: string; placeholder: string }[] = [
    { key: 'linkedin', label: 'LinkedIn', placeholder: 'linkedin.com/in/you' },
    { key: 'github', label: 'GitHub', placeholder: 'github.com/you' },
    { key: 'twitter', label: 'Twitter / X', placeholder: 'twitter.com/you' },
    { key: 'website', label: 'Website', placeholder: 'yoursite.com' },
    { key: 'instagram', label: 'Instagram', placeholder: 'instagram.com/you' },
    { key: 'dribbble', label: 'Dribbble', placeholder: 'dribbble.com/you' },
    { key: 'behance', label: 'Behance', placeholder: 'behance.net/you' },
    { key: 'youtube', label: 'YouTube', placeholder: 'youtube.com/@you' },
  ];

  readonly publicUrl = computed(() => {
    const u = this.store.portfolio()?.username;
    return u ? `${SITE_ORIGIN}/p/${u}` : '';
  });

  readonly defaultTitle = computed(() => {
    const p = this.store.portfolio();
    return p ? `${getDisplayName(p)}'s portfolio` : 'Your portfolio';
  });

  readonly defaultDescription = computed(() => {
    const p = this.store.portfolio();
    if (!p) return '';
    const about = p.sections.find(s => s.type === 'about')?.config as { body?: string } | undefined;
    const body = about?.body?.trim();
    if (body) return body.slice(0, 155);
    return `${getDisplayName(p)}'s professional portfolio.`;
  });

  social(social: PortfolioSocial | undefined, key: keyof PortfolioSocial): string {
    return social?.[key] ?? '';
  }

  setSocial(key: keyof PortfolioSocial, value: string): void {
    const current = this.store.portfolio()?.social ?? {};
    this.store.updateIdentityTyped({ social: { ...current, [key]: value } });
  }

  onUsername(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    // Normalised as typed: the URL is lowercase and hyphenated regardless of
    // what gets pasted in, so a user never saves a slug the server will reject.
    const slug = raw.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-{2,}/g, '-').slice(0, 50);
    this.store.updateIdentityTyped({ username: slug });
    void this.store.checkUsername(slug);
  }

  urlHint(): string {
    const p = this.store.portfolio();
    switch (this.store.usernameStatus()) {
      case 'checking': return 'Checking availability…';
      case 'available': return 'Available.';
      case 'taken': return 'That URL is taken. Try another.';
      case 'invalid': return 'Use 3–50 letters, numbers, hyphens or underscores.';
      default:
        return p?.username
          ? 'This is your public web address.'
          : 'Claim a URL to start saving and publishing.';
    }
  }

  urlHintClass(): string {
    switch (this.store.usernameStatus()) {
      case 'available': return 'text-emerald-600 dark:text-emerald-400';
      case 'taken':
      case 'invalid': return 'text-red-600 dark:text-red-400';
      default: return 'text-slate-500 dark:text-slate-400';
    }
  }

  urlBorderClass(): string {
    switch (this.store.usernameStatus()) {
      case 'available': return 'border-emerald-400 dark:border-emerald-700';
      case 'taken':
      case 'invalid': return 'border-red-400 dark:border-red-700';
      default: return 'border-slate-200 dark:border-slate-700';
    }
  }

  async copyUrl(): Promise<void> {
    const url = this.publicUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      // Clipboard can be blocked (insecure context, permission policy). The URL
      // is already visible and selectable, so there's nothing to recover from.
    }
  }

  /** Re-exported for the template's fallback image hint. */
  readonly profilePhoto = computed(() => {
    const p = this.store.portfolio();
    return p ? getProfilePhoto(p) : '';
  });
}
