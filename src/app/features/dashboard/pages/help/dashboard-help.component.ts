import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../shared/components/icon/icon.component';

interface Faq { q: string; a: string }

/**
 * Help & FAQ.
 *
 * Deliberately NOT a support ticket form. There is no contact/ticket model or
 * endpoint on this backend, so a form here would accept a problem report and
 * silently discard it — worse than offering none. Every route out of this page
 * goes somewhere that actually works: a real app route, or the existing
 * contact page.
 *
 * Answers state current behaviour, including the awkward parts (resumes are
 * device-local; Portfolio Only does not auto-renew), because a help page that
 * overstates the product generates the support load it exists to prevent.
 */
@Component({
  selector: 'app-dashboard-help',
  standalone: true,
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-help.component.html',
})
export class DashboardHelpComponent {
  readonly openId = signal<number | null>(0);

  toggle(i: number): void {
    this.openId.set(this.openId() === i ? null : i);
  }

  readonly faqs: Faq[] = [
    {
      q: 'Where are my saved resumes stored?',
      a: 'In this browser, on this device. ApnaConverter does not upload your resume content to a server, which also means a resume saved on your laptop will not appear on your phone. Download a PDF or Word copy of anything you want to keep permanently, and avoid clearing site data for apnaconverter.com.',
    },
    {
      q: 'Why does my downloaded PDF look different from the preview?',
      a: 'It should not. Export margins are read from each template\u2019s own page padding, so the PDF matches what you see. If a specific template still differs, note its name and tell us through the contact page — that is a bug, not a setting.',
    },
    {
      q: 'What is the difference between Pro and Portfolio Only?',
      a: 'Pro (Monthly or Yearly) unlocks everything: all resume templates with no watermark, the cover letter writer, the job tracker and the AI assistant. Portfolio Only is a narrower one-time purchase that unlocks just the three premium portfolio templates. Building, customising and publishing a portfolio, your public URL, SEO, the contact form and the visitor counter are all free and always have been.',
    },
    {
      q: 'Does Portfolio Only renew automatically?',
      a: 'No. It is a one-time payment covering 12 months, not a subscription. Nothing is charged again when it expires — you simply buy it once more if you still want it.',
    },
    {
      q: 'Can I cancel my subscription?',
      a: 'Yes, from the Billing page at any time. You keep Pro access until the end of the period you have already paid for; nothing is cut off the moment you cancel.',
    },
    {
      q: 'Someone filled in the contact form on my portfolio. Where does it go?',
      a: 'To the Enquiries page in this dashboard, and to your email address if email delivery succeeds. Enquiries are always stored here, so the copy in Enquiries is the reliable one.',
    },
    {
      q: 'How long are my converted files kept?',
      a: 'Converted output is temporary and is cleaned up periodically — download anything you need soon after converting. The record of the conversion stays in My Documents until you delete it, even after the file itself has been removed.',
    },
    {
      q: 'Are my uploaded files private?',
      a: 'Conversions run on our own server, files are tied to your account, and output links are individually tokenised rather than guessable. See the Privacy Policy for the full detail of what is stored and for how long.',
    },
    {
      q: 'Why was my resume download blocked?',
      a: 'That template is premium and your current plan does not include it. You can switch to any free template and download immediately, buy that single template outright, or upgrade to Pro for all of them.',
    },
    {
      q: 'Is my resume ATS-friendly?',
      a: 'Every template is built as real selectable text in a sensible reading order, which is what applicant tracking systems parse. For a scored assessment of your actual content, run the ATS Resume Checker.',
    },
  ];
}
