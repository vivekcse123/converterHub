import {
  Component, ChangeDetectionStrategy, OnInit, computed, inject, signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { SeoService } from '../../../../core/services/seo.service';
import { PORTFOLIO_TEMPLATES, PortfolioTemplateMeta } from '../../data/portfolio-templates.data';
import { TemplateThumbComponent } from '../../components/template-gallery/template-thumb.component';

/**
 * The public front door for the portfolio builder.
 *
 * Until now `/portfolio` was the authenticated dashboard, so a visitor who
 * clicked "Portfolio" in the header was bounced straight to `/login` and never
 * found out what the product was. This page is that missing introduction: it
 * renders without authentication, shows the real templates rather than talking
 * about them, and only asks for an account at the point where one is actually
 * needed (saving and publishing).
 *
 * Every capability listed in `featureGroups` maps to something that exists —
 * the section types in `SECTION_CATALOGUE`, the theme fields in
 * `PortfolioTheme`, the SEO fields in `PortfolioSeo`, or the `views` counter
 * the public endpoint increments. Nothing here is aspirational; a landing page
 * that promises a feature the builder lacks is a bug that surfaces as a refund.
 */
@Component({
  selector: 'app-portfolio-landing',
  standalone: true,
  imports: [RouterLink, TemplateThumbComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <!-- ───────────────────────── Hero ───────────────────────── -->
    <section class="relative overflow-hidden bg-white dark:bg-navy-950">
      <!-- Soft brand wash. Decorative only, and behind everything. -->
      <div class="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div class="absolute -top-32 -right-24 w-[34rem] h-[34rem] rounded-full bg-primary-50 dark:bg-primary-950/40 blur-3xl opacity-70"></div>
      </div>

      <div class="container-app py-14 sm:py-20 lg:py-24">
        <div class="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] gap-10 lg:gap-14 items-center">

          <!-- Copy -->
          <div>
            <p class="eyebrow mb-4">Portfolio Builder</p>

            <h1 class="display-1">
              Your work deserves a portfolio that stands out.
            </h1>

            <p class="mt-5 section-subtitle max-w-xl">
              Create, customise and publish a professional personal website, with no coding, no
              hosting to configure and no template wrestling. Pick a design, add your projects
              and experience, and go live at your own address in an afternoon.
            </p>

            <div class="mt-8 flex flex-wrap gap-3">
              <a [routerLink]="primaryCtaLink()" [queryParams]="primaryCtaParams()"
                 class="btn btn-primary btn-lg">
                {{ primaryCtaLabel() }}
              </a>
              <a routerLink="/portfolio/templates" class="btn btn-outline btn-lg">
                Explore templates
              </a>
            </div>

            <!-- Concrete, checkable claims only. -->
            <ul class="mt-8 flex flex-wrap gap-x-6 gap-y-2.5">
              @for (point of heroPoints; track point) {
                <li class="inline-flex items-center gap-2 text-[13px] font-medium text-content-secondary">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                       class="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                  </svg>
                  {{ point }}
                </li>
              }
            </ul>
          </div>

          <!-- Real portfolio preview, in browser chrome -->
          <div>
            <figure class="lp-card overflow-hidden">
              <!-- Chrome -->
              <div class="flex items-center gap-2 px-3 h-10 border-b border-border bg-surface-light">
                <span class="flex gap-1.5 shrink-0" aria-hidden="true">
                  <span class="w-2.5 h-2.5 rounded-full bg-navy-200 dark:bg-navy-700"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-navy-200 dark:bg-navy-700"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-navy-200 dark:bg-navy-700"></span>
                </span>
                <span class="flex-1 min-w-0 text-center">
                  <span class="inline-block max-w-full truncate text-[11.5px] font-medium text-content-muted px-3 py-1 rounded-md bg-elevated border border-border">
                    apnaconverter.com/p/alexrivera
                  </span>
                </span>
                <span class="w-12 shrink-0" aria-hidden="true"></span>
              </div>

              <!-- The actual template component, rendered live and scaled. -->
              <div class="relative aspect-[16/11] bg-white">
                <app-template-thumb [templateId]="heroTemplate().id" />
              </div>

              <figcaption class="flex flex-wrap items-center gap-2 px-3 py-3 border-t border-border bg-surface-light">
                <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-content-muted mr-1">
                  Live preview
                </span>
                @for (t of templates; track t.id) {
                  <button type="button" (click)="heroTemplateId.set(t.id)"
                          class="text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[32px] rounded-lg border transition-colors"
                          [class]="heroTemplateId() === t.id
                            ? 'border-primary-600 bg-primary-600 text-white'
                            : 'border-border text-content-secondary hover:border-primary-300 bg-elevated'"
                          [attr.aria-pressed]="heroTemplateId() === t.id">
                    {{ t.name }}
                  </button>
                }
              </figcaption>
            </figure>

            <p class="mt-3 text-[12.5px] text-content-muted text-center">
              Each preview is the real template rendered live with sample content, not a mockup.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ──────────────────── How it works ──────────────────── -->
    <section class="lp-section lp-band">
      <div class="container-app">
        <div class="max-w-2xl">
          <p class="eyebrow mb-3">How it works</p>
          <h2 class="lp-heading">Live in three steps.</h2>
        </div>

        <ol class="mt-10 grid gap-8 sm:gap-6 sm:grid-cols-3">
          @for (step of steps; track step.n) {
            <li class="relative sm:pr-6">
              <span class="block text-[2.5rem] font-bold leading-none text-primary-600/25 dark:text-primary-400/25 numeric">
                {{ step.n }}
              </span>
              <h3 class="mt-3 heading-3">{{ step.title }}</h3>
              <p class="mt-2 text-[14px] leading-relaxed text-content-secondary">{{ step.body }}</p>
            </li>
          }
        </ol>
      </div>
    </section>

    <!-- ───────────────────── Templates ───────────────────── -->
    <section id="templates" class="lp-section bg-white dark:bg-navy-950">
      <div class="container-app">
        <div class="flex flex-wrap items-end justify-between gap-4 mb-9">
          <div class="max-w-2xl">
            <p class="eyebrow mb-3">Templates</p>
            <h2 class="lp-heading">Five genuinely different websites.</h2>
            <p class="mt-4 section-subtitle">
              Two are free to use and publish. Three come with Pro. Open any one of them
              full-screen before you create an account. No sign-up to look around.
            </p>
          </div>
          <a routerLink="/portfolio/templates" class="btn btn-outline shrink-0">
            View all templates
          </a>
        </div>

        <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (t of templates; track t.id) {
            <article class="lp-card-hover flex flex-col overflow-hidden">
              <a [routerLink]="['/portfolio/templates', t.id]"
                 class="relative block aspect-[4/3] border-b border-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                 [attr.aria-label]="'Preview the ' + t.name + ' template'">
                <!-- Deferred until scrolled to. Each thumb mounts a complete
                     theme component and imports that theme's chunk; eagerly
                     there were six live portfolio websites on this page before
                     first paint, five of them below the fold. The placeholder
                     holds the same box, so nothing reflows when it swaps in. -->
                @defer (on viewport) {
                  <app-template-thumb [templateId]="t.id" />
                } @placeholder {
                  <div class="absolute inset-0 bg-surface-light"></div>
                }
                <span class="absolute top-2.5 right-2.5 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md"
                      [class]="t.tier === 'premium'
                        ? 'bg-warning-500 text-navy-900'
                        : 'bg-success-600 text-white'">
                  {{ t.tier === 'premium' ? 'Premium' : 'Free' }}
                </span>
              </a>

              <div class="p-4 flex flex-col flex-1">
                <h3 class="heading-3">{{ t.name }}</h3>
                <p class="mt-1.5 text-[12.5px] leading-relaxed text-content-secondary">{{ t.description }}</p>
                <p class="mt-2.5 text-[11.5px] font-semibold text-content-muted">
                  Ideal for {{ lowerFirst(t.suitedTo) }}
                </p>

                <div class="mt-4 pt-4 border-t border-border flex gap-2">
                  <a [routerLink]="['/portfolio/templates', t.id]"
                     class="btn btn-outline btn-sm flex-1">
                    Preview
                  </a>
                  <a [routerLink]="createLink()" [queryParams]="createParamsFor(t)"
                     class="btn btn-primary btn-sm flex-1">
                    Use this
                  </a>
                </div>
              </div>
            </article>
          }

          <!-- Free vs Pro, stated plainly rather than as a pricing table. -->
          <article class="lp-card p-5 flex flex-col justify-center bg-surface-light">
            <h3 class="heading-3">Free or Pro?</h3>
            <p class="mt-2 text-[13px] leading-relaxed text-content-secondary">
              On a free template you get the complete builder: every section, full design
              control, your own public URL and unlimited edits. Pro unlocks the three
              premium templates. Switching template never changes your content.
            </p>
            <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
               class="btn btn-navy btn-sm mt-4 self-start">
              See Pro plans
            </a>
          </article>
        </div>
      </div>
    </section>

    <!-- ───────────────────── Features ───────────────────── -->
    <section class="lp-section lp-band">
      <div class="container-app">
        <div class="max-w-2xl mb-10">
          <p class="eyebrow mb-3">What you can build</p>
          <h2 class="lp-heading">Everything a personal site needs.</h2>
          <p class="mt-4 section-subtitle">
            Add only the sections you want, in any order. Each one is a real editor with
            real fields, not a text box pretending to be a website.
          </p>
        </div>

        <div class="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          @for (group of featureGroups; track group.title) {
            <div>
              <div class="flex items-center gap-2.5 mb-4">
                <span class="lp-icon-tile">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                       class="w-[18px] h-[18px]" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" [attr.d]="group.icon"/>
                  </svg>
                </span>
                <h3 class="heading-3">{{ group.title }}</h3>
              </div>
              <ul class="space-y-2.5">
                @for (item of group.items; track item) {
                  <li class="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-content-secondary">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                         class="w-[15px] h-[15px] mt-[3px] shrink-0 text-primary-600 dark:text-primary-400" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/>
                    </svg>
                    <span>{{ item }}</span>
                  </li>
                }
              </ul>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- ───────────────────── Closing CTA ───────────────────── -->
    <section class="lp-band-dark">
      <div class="container-app py-14 sm:py-16">
        <div class="max-w-2xl">
          <h2 class="text-[1.75rem] sm:text-[2.25rem] font-bold leading-tight tracking-[-0.02em] text-white">
            Start with a template. Publish today.
          </h2>
          <p class="mt-4 text-[15px] leading-relaxed text-navy-200">
            You can explore every template and build your whole site before you commit.
            An account is only needed when you save or publish.
          </p>
          <div class="mt-7 flex flex-wrap gap-3">
            <a [routerLink]="primaryCtaLink()" [queryParams]="primaryCtaParams()"
               class="btn btn-lg bg-white text-navy-900 border border-white hover:bg-navy-100">
              {{ primaryCtaLabel() }}
            </a>
            <a routerLink="/portfolio/templates"
               class="btn btn-lg bg-transparent text-white border border-navy-600 hover:bg-navy-800">
              Explore templates
            </a>
          </div>
        </div>
      </div>
    </section>
  `,
})
export class PortfolioLandingComponent implements OnInit {
  private auth = inject(AuthService);
  private seo = inject(SeoService);

  readonly templates = PORTFOLIO_TEMPLATES;

  /** Which template the hero frame is showing. Starts on the first free one so
   *  the first thing a visitor sees is something they can actually use. */
  readonly heroTemplateId = signal<string>(
    (PORTFOLIO_TEMPLATES.find(t => t.tier === 'free') ?? PORTFOLIO_TEMPLATES[0]).id);

  readonly heroTemplate = computed<PortfolioTemplateMeta>(() =>
    this.templates.find(t => t.id === this.heroTemplateId()) ?? this.templates[0]);

  readonly isLoggedIn = computed(() => this.auth.isLoggedIn());

  readonly heroPoints = [
    'Two templates free, forever',
    'Your own apnaconverter.com/p/ address',
    'Mobile-ready on every device',
    'No code, no hosting setup',
  ];

  readonly steps = [
    {
      n: '01',
      title: 'Choose a professional template',
      body: 'Five designs built for different kinds of work: developer, designer, freelancer, ' +
        'senior professional. Preview each one full-screen first, and switch whenever you like.',
    },
    {
      n: '02',
      title: 'Customise content, sections and design',
      body: 'Add the sections you need, write your content with live preview beside you, and ' +
        'set the palette, fonts, spacing and light or dark mode to taste.',
    },
    {
      n: '03',
      title: 'Publish and share',
      body: 'Claim your username and publish. Your site goes live at a clean public URL you ' +
        'can put on a CV, in an email signature or on LinkedIn.',
    },
  ];

  /**
   * Grouped capabilities. Each bullet corresponds to a shipped section type,
   * theme field, SEO field or the real view counter — see the class comment.
   */
  readonly featureGroups = [
    {
      title: 'Introduce yourself',
      icon: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6',
      items: [
        'Hero with your name, role, photo and call-to-action',
        'About section with a longer story and highlights',
        'Availability badge and location',
        'Social links: LinkedIn, GitHub, X, Dribbble, Behance and more',
      ],
    },
    {
      title: 'Prove your experience',
      icon: 'M3 8h18v12H3zM9 8V5a2 2 0 012-2h2a2 2 0 012 2v3',
      items: [
        'Work experience with roles, companies and outcomes',
        'Education, degrees and coursework',
        'Certifications and achievements',
        'Skills and tech stack, grouped by area with levels',
      ],
    },
    {
      title: 'Show the work',
      icon: 'M4 5h16v14H4zM4 10h16M9 10v9',
      items: [
        'Projects and case studies with images and links',
        'Services you offer, with pricing if you want it',
        'Testimonials from clients and colleagues',
        'Blog posts and writing',
      ],
    },
    {
      title: 'Let people reach you',
      icon: 'M4 5h16v14H4zM4 7l8 6 8-6',
      items: [
        'A working contact form that emails you the enquiry',
        'Downloadable CV: upload a PDF or link a resume you built here',
        'Email, phone and location, shown only if you add them',
      ],
    },
    {
      title: 'Make it yours',
      icon: 'M12 3l2.5 5.5L20 10l-4 4 1 6-5-2.8L7 20l1-6-4-4 5.5-1.5z',
      items: [
        'Colour palettes plus your own accent and background colours',
        'Font pairing, type scale and section spacing',
        'Light or dark mode, corner radius and button style',
        'Navigation, hero and footer layout variants',
      ],
    },
    {
      title: 'Publish properly',
      icon: 'M12 21c4.97 0 9-4.03 9-9s-4.03-9-9-9-9 4.03-9 9 4.03 9 9 9zM3 12h18M12 3c2.2 2.6 2.2 15.4 0 18M12 3c-2.2 2.6-2.2 15.4 0 18',
      items: [
        'Custom profile URL at apnaconverter.com/p/your-name',
        'SEO title, description and social sharing image',
        'Responsive layout on phones, tablets and desktop',
        'A visitor count for your published site',
      ],
    },
  ];

  // ── CTA routing ──────────────────────────────────────────────────────────
  //
  // A signed-in visitor already has a portfolio (or an empty one waiting), so
  // the primary action takes them to their own dashboard. A guest is sent to
  // registration carrying a returnUrl, so that finishing sign-up drops them in
  // the builder rather than on the generic dashboard.

  createLink(): string {
    return this.isLoggedIn() ? '/portfolio/edit' : '/register';
  }

  createParamsFor(template: PortfolioTemplateMeta): Record<string, string> {
    return this.isLoggedIn()
      ? { template: template.id }
      : { returnUrl: `/portfolio/edit?template=${template.id}` };
  }

  primaryCtaLabel(): string {
    return this.isLoggedIn() ? 'Go to my portfolio' : 'Create my portfolio';
  }

  primaryCtaLink(): string {
    return this.isLoggedIn() ? '/portfolio/dashboard' : '/register';
  }

  primaryCtaParams(): Record<string, string> {
    return this.isLoggedIn() ? {} : { returnUrl: '/portfolio/edit' };
  }

  lowerFirst(value: string): string {
    return value.charAt(0).toLowerCase() + value.slice(1);
  }

  ngOnInit(): void {
    this.seo.setPage({
      title: 'Portfolio Website Builder: Build & Publish Your Portfolio | ApnaConverter',
      description:
        'Create a professional portfolio website without coding. Five designer templates, ' +
        'full design control, a working contact form and your own public URL. Two templates free.',
      canonical: 'https://www.apnaconverter.com/portfolio',
      keywords:
        'portfolio website builder, personal website builder, online portfolio, ' +
        'developer portfolio, designer portfolio, free portfolio builder',
    });
  }
}
