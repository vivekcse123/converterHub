import { Component, ChangeDetectionStrategy, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';

type FormState = 'idle' | 'sending' | 'sent' | 'error';

/**
 * The enquiry form rendered inside a published portfolio's contact section.
 *
 * It posts to a real endpoint and reports the real outcome. In the editor and
 * the template gallery `live` is false, where it deliberately refuses to
 * pretend: submitting there says the form works once published rather than
 * showing a fabricated success message.
 *
 * Spam defences are layered with the server's: a honeypot field no human sees,
 * and a minimum time-on-form, both of which the endpoint also enforces.
 */
@Component({
  selector: 'app-portfolio-contact-form',
  standalone: true,
  imports: [FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (state() === 'sent') {
      <div class="p-6 text-center" role="status"
           [style.border-radius]="'var(--pf-radius-lg)'"
           [style.background]="'var(--pf-accent-soft)'"
           [style.border]="'1px solid var(--pf-accent-line)'">
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"
             class="mx-auto mb-3" [style.color]="'var(--pf-accent)'">
          <circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>
        </svg>
        <p class="font-semibold" [style.color]="'var(--pf-heading)'">Message sent</p>
        <p class="text-sm mt-1" [style.color]="'var(--pf-muted)'">Thanks for reaching out — you'll get a reply soon.</p>
      </div>
    } @else {
      <form (ngSubmit)="submit()" novalidate class="grid gap-3.5 sm:grid-cols-2">
        <label class="grid gap-1.5">
          <span class="text-[12.5px] font-medium" [style.color]="'var(--pf-muted)'">Name</span>
          <input name="name" [(ngModel)]="model.name" autocomplete="name" required maxlength="100"
                 class="pf-input" [class.pf-invalid]="touched() && !model.name.trim()"
                 [attr.aria-invalid]="touched() && !model.name.trim()">
        </label>

        <label class="grid gap-1.5">
          <span class="text-[12.5px] font-medium" [style.color]="'var(--pf-muted)'">Email</span>
          <input name="email" type="email" [(ngModel)]="model.email" autocomplete="email" required maxlength="200"
                 class="pf-input" [class.pf-invalid]="touched() && !emailValid()"
                 [attr.aria-invalid]="touched() && !emailValid()">
        </label>

        <label class="grid gap-1.5 sm:col-span-2">
          <span class="text-[12.5px] font-medium" [style.color]="'var(--pf-muted)'">Subject</span>
          <input name="subject" [(ngModel)]="model.subject" maxlength="150" class="pf-input">
        </label>

        <label class="grid gap-1.5 sm:col-span-2">
          <span class="text-[12.5px] font-medium" [style.color]="'var(--pf-muted)'">Message</span>
          <textarea name="message" [(ngModel)]="model.message" rows="5" required maxlength="4000"
                    class="pf-input resize-y min-h-[120px]"
                    [class.pf-invalid]="touched() && model.message.trim().length < 10"
                    [attr.aria-invalid]="touched() && model.message.trim().length < 10"></textarea>
        </label>

        <!-- Honeypot: positioned off-screen rather than display:none, because
             some bots skip hidden inputs but will happily fill this one. -->
        <div class="absolute -left-[9999px] w-px h-px overflow-hidden" aria-hidden="true">
          <label>Company website<input name="website" [(ngModel)]="model.website" tabindex="-1" autocomplete="off"></label>
        </div>

        @if (error()) {
          <p class="sm:col-span-2 text-[13px] font-medium" role="alert" [style.color]="'var(--pf-danger, #dc2626)'">{{ error() }}</p>
        }

        <div class="sm:col-span-2 flex items-center gap-3 flex-wrap">
          <button type="submit" [disabled]="state() === 'sending'"
                  class="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
                  [style.border-radius]="'var(--pf-radius-pill)'"
                  [style.background]="'var(--pf-btn-bg)'"
                  [style.color]="'var(--pf-btn-fg)'"
                  [style.border]="'1px solid var(--pf-btn-border)'">
            @if (state() === 'sending') {
              <span class="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
              Sending…
            } @else {
              {{ ctaLabel() }}
            }
          </button>
          @if (!live()) {
            <span class="text-[12.5px]" [style.color]="'var(--pf-muted)'">Live once you publish</span>
          }
        </div>
      </form>
    }
  `,
  styles: [`
    :host { position: relative; display: block; }
    .pf-input {
      width: 100%;
      padding: 0.7rem 0.9rem;
      font-size: 0.95rem;
      font-family: inherit;
      color: var(--pf-heading);
      background: var(--pf-bg);
      border: 1px solid var(--pf-border);
      border-radius: var(--pf-radius-sm);
      outline: none;
      transition: border-color .15s ease, box-shadow .15s ease;
    }
    .pf-input:focus-visible {
      border-color: var(--pf-accent);
      box-shadow: 0 0 0 3px var(--pf-accent-soft);
    }
    .pf-invalid { border-color: var(--pf-danger, #dc2626); }
  `],
})
export class PortfolioContactFormComponent {
  /** The published portfolio's slug — the endpoint routes the mail by it. */
  readonly username = input<string>('');
  readonly ctaLabel = input<string>('Send message');
  /** False in the editor preview and template gallery, where no message is sent. */
  readonly live = input<boolean>(false);

  private api = inject(ApiService);

  readonly state = signal<FormState>('idle');
  readonly error = signal<string>('');
  readonly touched = signal(false);

  readonly model = { name: '', email: '', subject: '', message: '', website: '' };

  private readonly mountedAt = Date.now();

  emailValid(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.model.email.trim());
  }

  async submit(): Promise<void> {
    this.touched.set(true);
    this.error.set('');

    if (!this.model.name.trim() || !this.emailValid() || this.model.message.trim().length < 10) {
      this.error.set('Please add your name, a valid email, and a message of at least 10 characters.');
      return;
    }

    if (!this.live() || !this.username()) {
      this.error.set('This is a preview — the form will deliver messages once your portfolio is published.');
      return;
    }

    this.state.set('sending');
    try {
      await firstValueFrom(this.api.post<any>(`public/portfolio/${this.username()}/contact`, {
        name: this.model.name.trim(),
        email: this.model.email.trim(),
        subject: this.model.subject.trim(),
        message: this.model.message.trim(),
        website: this.model.website,                 // honeypot, must stay empty
        elapsedMs: Date.now() - this.mountedAt,      // server rejects sub-second submits
      }));
      this.state.set('sent');
    } catch (err: any) {
      this.state.set('error');
      const status = err?.status;
      this.error.set(
        status === 429 ? 'Too many messages sent from this device. Please try again later.'
        : status === 400 ? (err?.error?.message || 'Please check the form and try again.')
        : 'Could not send your message. Please email directly instead.'
      );
    }
  }
}
