import {
  Component, ChangeDetectionStrategy, OnInit, computed, inject, signal,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService, CAPABILITY } from '../../../../core/services/auth.service';
import { SeoService } from '../../../../core/services/seo.service';
import {
  PORTFOLIO_TEMPLATES, PortfolioTemplateMeta, canUseTemplate, getTemplateMeta,
} from '../../data/portfolio-templates.data';
import { demoPortfolioForTemplate } from '../../data/portfolio-demo-content.data';
import { DeviceMode } from '../../components/workspace/live-preview.component';
import { templateComponentSignal } from '../../themes/shared/template-loader';

const DEVICE_WIDTH: Record<DeviceMode, number> = {
  desktop: 1440, laptop: 1366, tablet: 768, mobile: 390,
};

/**
 * A public, linkable, full-page preview of one template.
 *
 * The gallery already has a preview dialog, but a dialog has no URL — it
 * cannot be shared, linked from the landing page, or indexed. This route is
 * the addressable version: the same real template component, rendered with the
 * same sample content, at a chosen device width.
 *
 * It renders for logged-out visitors on purpose. Browsing a template exposes
 * nothing private, and requiring an account to look at a design was the whole
 * problem this change set out to fix. The account is asked for at the point
 * the visitor wants to *build*, not look.
 */
@Component({
  selector: 'app-template-preview-page',
  standalone: true,
  imports: [NgComponentOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="fixed inset-0 flex flex-col bg-navy-100 dark:bg-navy-950">

      <!-- ── Bar ── -->
      <header class="shrink-0 flex items-center gap-2 px-3 sm:px-4 h-14 bg-elevated border-b border-border min-w-0">
        <a routerLink="/portfolio/templates" aria-label="Back to all templates"
           class="shrink-0 inline-flex items-center gap-1.5 text-[12.5px] font-semibold px-2 py-2 rounded-lg text-content-secondary hover:bg-surface-light transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7"/>
          </svg>
          <span class="hidden sm:inline">All templates</span>
        </a>

        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h1 class="text-[13px] font-bold text-content-primary truncate">{{ template().name }}</h1>
            <span class="shrink-0 text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
                  [class]="template().tier === 'premium'
                    ? 'bg-warning-500 text-navy-900'
                    : 'bg-success-600 text-white'">
              {{ template().tier === 'premium' ? 'Premium' : 'Free' }}
            </span>
          </div>
          <p class="text-[11px] text-content-muted truncate">{{ template().suitedTo }}</p>
        </div>

        <!-- Device widths -->
        <div class="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-surface-light shrink-0"
             role="group" aria-label="Preview width">
          @for (d of devices; track d.mode) {
            <button type="button" (click)="device.set(d.mode)"
                    class="px-2.5 py-1.5 min-h-[32px] rounded-md transition-colors"
                    [class]="device() === d.mode
                      ? 'bg-elevated shadow-sm text-primary-600 dark:text-primary-400'
                      : 'text-content-muted hover:text-content-primary'"
                    [attr.aria-pressed]="device() === d.mode"
                    [attr.aria-label]="d.label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4" aria-hidden="true">
                <path [attr.d]="d.icon"/>
              </svg>
            </button>
          }
        </div>

        @if (needsPro()) {
          <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
             class="shrink-0 btn btn-sm bg-warning-500 text-navy-900 border border-warning-600 hover:bg-warning-400">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 118 0v4"/>
            </svg>
            <span class="hidden sm:inline ml-1.5">Unlock from &#8377;149</span><span class="sm:hidden ml-1">&#8377;149</span>
          </a>
        } @else {
          <a [routerLink]="useLink()" [queryParams]="useParams()" class="shrink-0 btn btn-primary btn-sm">
            <span class="hidden sm:inline">Use this template</span><span class="sm:hidden">Use</span>
          </a>
        }
      </header>

      <!-- ── Stage ── -->
      <div class="flex-1 min-h-0 overflow-auto p-0 sm:p-5 grid justify-center place-items-start">
        <div class="bg-white shrink-0 w-full"
             [class]="device() === 'desktop' ? '' : 'sm:rounded-xl overflow-hidden shadow-2xl'"
             [style.max-width.px]="device() === 'desktop' ? null : width()">
          <ng-container [ngComponentOutlet]="templateComponent()"
                        [ngComponentOutletInputs]="inputs()" />
        </div>
      </div>

      <!-- ── Switch template ── -->
      <nav class="shrink-0 flex items-center gap-2 px-3 sm:px-4 py-2.5 bg-elevated border-t border-border overflow-x-auto"
           aria-label="Other templates">
        <span class="shrink-0 text-[10.5px] font-bold uppercase tracking-[0.08em] text-content-muted mr-1">
          Compare
        </span>
        @for (t of templates; track t.id) {
          <a [routerLink]="['/portfolio/templates', t.id]"
             class="shrink-0 text-[11.5px] font-semibold px-2.5 py-1.5 min-h-[32px] inline-flex items-center rounded-lg border transition-colors"
             [class]="t.id === template().id
               ? 'border-primary-600 bg-primary-600 text-white'
               : 'border-border text-content-secondary hover:border-primary-300'"
             [attr.aria-current]="t.id === template().id ? 'page' : null">
            {{ t.name }}
            @if (t.tier === 'premium') {
              <span class="ml-1.5 text-[9px] font-bold uppercase tracking-wider opacity-70">Pro</span>
            }
          </a>
        }
      </nav>
    </div>
  `,
})
export class TemplatePreviewPageComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private seo = inject(SeoService);

  readonly templates = PORTFOLIO_TEMPLATES;
  readonly device = signal<DeviceMode>('desktop');

  private readonly templateId = signal<string>(PORTFOLIO_TEMPLATES[0].id);

  readonly template = computed<PortfolioTemplateMeta>(() => getTemplateMeta(this.templateId()));
  readonly templateComponent = templateComponentSignal(this.templateId);

  /** Premium template + no premium-template entitlement. Guests see the call too, which
   *  is accurate: they cannot adopt it on a free account either. */
  readonly needsPro = computed(() =>
    !canUseTemplate(
      this.template().id,
      this.auth.isLoggedIn() && this.auth.hasCapability(CAPABILITY.PORTFOLIO_PREMIUM_TEMPLATES),
    ));

  readonly inputs = computed(() => ({
    portfolio: demoPortfolioForTemplate(this.template().id),
    live: false,
  }));

  readonly devices: { mode: DeviceMode; label: string; icon: string }[] = [
    { mode: 'desktop', label: 'Desktop', icon: 'M2 4.5h20v12H2zM8 20.5h8M12 16.5v4' },
    { mode: 'laptop',  label: 'Laptop',  icon: 'M4 5.5h16v10H4zM2 18.5h20' },
    { mode: 'tablet',  label: 'Tablet',  icon: 'M5.5 2.5h13v19h-13zM11 18.5h2' },
    { mode: 'mobile',  label: 'Mobile',  icon: 'M7.5 2.5h9v19h-9zM11 18.5h2' },
  ];

  width(): number { return DEVICE_WIDTH[this.device()]; }

  useLink(): string {
    return this.auth.isLoggedIn() ? '/portfolio/edit' : '/register';
  }

  useParams(): Record<string, string> {
    const id = this.template().id;
    return this.auth.isLoggedIn()
      ? { template: id }
      : { returnUrl: `/portfolio/edit?template=${id}` };
  }

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const raw = params.get('id') ?? '';
      const meta = getTemplateMeta(raw);

      // An unknown slug would otherwise silently render the first template
      // under a wrong URL — two URLs for one page, which is an SEO duplicate
      // and a confusing back button. Redirect to the canonical one instead.
      if (meta.id !== raw) {
        void this.router.navigate(['/portfolio/templates', meta.id], { replaceUrl: true });
        return;
      }

      this.templateId.set(meta.id);
      this.seo.setPage({
        title: `${meta.name}: Portfolio Template Preview | ApnaConverter`,
        description:
          `${meta.summary} Preview the ${meta.name} portfolio template live, then build and ` +
          `publish your own personal website, with no coding required.`,
        canonical: `https://www.apnaconverter.com/portfolio/templates/${meta.id}`,
      });
    });
  }
}
