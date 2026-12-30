import {
  Component, ChangeDetectionStrategy, OnDestroy, OnInit, computed, inject, signal,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Meta } from '@angular/platform-browser';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { SeoService } from '../../../../core/services/seo.service';
import { JsonLdService } from '../../../../core/services/json-ld.service';
import {
  PortfolioData, getDisplayName, getProfilePhoto, getTagline, mapServerPortfolio, resolveMediaUrl,
} from '../../models/portfolio.model';
import { getTemplateMeta } from '../../data/portfolio-templates.data';
import { cfg, publishedSections } from '../../themes/shared/theme-helpers';
import { templateComponentSignal } from '../../themes/shared/template-loader';

const SITE_URL = 'https://www.apnaconverter.com';

/**
 * The published portfolio at /p/:username.
 *
 * Renders the `published` snapshot only — never the draft — so unpublished
 * edits cannot leak. `live` is true here and only here, which is what lets the
 * contact form actually deliver a message.
 */
@Component({
  selector: 'app-public-portfolio',
  standalone: true,
  imports: [NgComponentOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <div class="min-h-screen bg-slate-50 dark:bg-slate-950 grid place-items-center">
        <div class="flex flex-col items-center gap-3">
          <span class="w-10 h-10 border-[3px] border-primary-500 border-t-transparent rounded-full animate-spin"></span>
          <p class="text-slate-500 dark:text-slate-400 text-sm">Loading portfolio…</p>
        </div>
      </div>
    } @else if (!portfolio()) {
      <div class="min-h-screen bg-slate-50 dark:bg-slate-950 grid place-items-center p-6">
        <div class="text-center max-w-sm">
          <div class="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid place-items-center mx-auto mb-5" aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" class="text-slate-500 dark:text-slate-400">
              <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6"/>
            </svg>
          </div>
          <h1 class="text-xl font-bold text-slate-900 dark:text-white mb-2">Portfolio not found</h1>
          <p class="text-slate-600 dark:text-slate-300 text-sm mb-7">
            This portfolio doesn't exist, or its owner has taken it offline.
          </p>
          <a routerLink="/portfolio"
             class="inline-flex items-center text-sm font-bold px-5 py-3 min-h-[46px] rounded-xl bg-primary-600 hover:bg-primary-700 text-white transition-colors">
            Build your own portfolio
          </a>
        </div>
      </div>
    } @else {
      <ng-container [ngComponentOutlet]="templateComponent()"
                    [ngComponentOutletInputs]="{ portfolio: portfolio()!, live: true }" />

      <!-- Platform credit, kept visually separate from the customer's own
           footer so it can't be mistaken for part of their design. -->
      <aside class="py-5 px-4 text-center bg-slate-950 text-slate-400">
        <p class="text-[11.5px]">
          Built with
          <a routerLink="/" class="inline-flex items-center min-h-[24px] font-semibold text-slate-200 hover:text-white transition-colors">ApnaConverter</a>
          ·
          <a routerLink="/portfolio" class="inline-flex items-center min-h-[24px] font-semibold text-slate-200 hover:text-white transition-colors">Create yours free</a>
        </p>
      </aside>
    }
  `,
})
export class PublicPortfolioComponent implements OnInit, OnDestroy {
  private route  = inject(ActivatedRoute);
  private api    = inject(ApiService);
  private seo    = inject(SeoService);
  private jsonLd = inject(JsonLdService);
  private meta   = inject(Meta);

  readonly loading   = signal(true);
  readonly portfolio = signal<PortfolioData | null>(null);

  readonly templateComponent = templateComponentSignal(
    computed(() => this.portfolio()?.theme.templateId));

  async ngOnInit(): Promise<void> {
    const username = this.route.snapshot.paramMap.get('username') ?? '';
    try {
      const res = await firstValueFrom(this.api.get<any>(`public/portfolio/${username}`));
      const doc = res.data?.portfolio;
      const p: PortfolioData | null = doc ? mapServerPortfolio(doc, 'published') : null;
      this.portfolio.set(p);
      if (p) this.applySeo(p);
    } catch {
      this.portfolio.set(null);
    } finally {
      this.loading.set(false);
    }
  }

  private applySeo(p: PortfolioData): void {
    const displayName = getDisplayName(p);
    const tagline     = getTagline(p);
    const pageUrl     = `${SITE_URL}/p/${p.username}`;
    const sections    = publishedSections(p);

    const about = sections.find(s => s.type === 'about');
    const aboutBody = about ? cfg.about(about).body : '';

    const skillsSection = sections.find(s => s.type === 'skills');
    const skillNames = skillsSection
      ? cfg.skills(skillsSection).groups.flatMap(g => g.items.map(i => i.name))
      : [];

    const projectsSection = sections.find(s => s.type === 'projects');
    const projects = projectsSection ? cfg.projects(projectsSection).items : [];

    const description = p.metaDescription
      || (aboutBody ? aboutBody.replace(/\s+/g, ' ').trim().slice(0, 158) : '')
      || `${displayName}${tagline ? ': ' + tagline : ''}. Portfolio, projects and contact details.`;

    // The sharing image falls back to the profile photo, and both are resolved
    // to absolute URLs — a host-relative /portfolio-media path is not fetchable
    // by a social crawler.
    const shareImage = resolveMediaUrl(p.ogImageUrl || getProfilePhoto(p));

    this.seo.setPage({
      title: p.metaTitle || `${displayName}${tagline ? ': ' + tagline : ''} | Portfolio`,
      description,
      canonical: pageUrl,
      ogType: 'profile',
      ogImage: shareImage || undefined,
      ogImageAlt: shareImage ? `${displayName}` : undefined,
    });

    // `SeoService.setPage` has no robots option, and that service is shared
    // app-wide, so the tag is managed here instead of widening its API.
    // Drafts never reach this component at all (the endpoint serves only the
    // published snapshot), so this is purely the owner's own indexing choice.
    this.setRobots(p.noIndex ? 'noindex, nofollow' : null);

    const socialLinks = [
      p.social?.linkedin, p.social?.github, p.social?.twitter, p.social?.website,
      p.social?.instagram, p.social?.dribbble, p.social?.behance, p.social?.youtube,
    ].filter(Boolean);

    this.jsonLd.setJsonLd('public-portfolio', {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      name: `${displayName}'s Portfolio`,
      url: pageUrl,
      mainEntity: {
        '@type': 'Person',
        name: displayName,
        jobTitle: tagline || undefined,
        description: aboutBody || undefined,
        image: shareImage || undefined,
        email: p.email || undefined,
        telephone: p.phone || undefined,
        address: p.location ? { '@type': 'PostalAddress', addressLocality: p.location } : undefined,
        sameAs: socialLinks.length ? socialLinks : undefined,
        knowsAbout: skillNames.length ? skillNames : undefined,
      },
    });

    if (projects.length) {
      this.jsonLd.setJsonLd('public-portfolio-projects', {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${displayName}'s projects`,
        itemListElement: projects.map((proj, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: proj.title,
          description: proj.description || undefined,
          url: proj.url || proj.githubUrl || undefined,
        })),
      });
    }

    this.jsonLd.setJsonLd('public-portfolio-breadcrumb', {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Portfolios', item: `${SITE_URL}/portfolio` },
        { '@type': 'ListItem', position: 3, name: displayName, item: pageUrl },
      ],
    });
  }

  /** Adds or clears the robots meta. Passing null removes it, which matters
   *  because the tag would otherwise persist onto the next route the user
   *  visits and quietly de-index an unrelated page. */
  private setRobots(content: string | null): void {
    if (content) this.meta.updateTag({ name: 'robots', content });
    else this.meta.removeTag("name='robots'");
  }

  ngOnDestroy(): void {
    this.jsonLd.removeJsonLd('public-portfolio');
    this.jsonLd.removeJsonLd('public-portfolio-projects');
    this.jsonLd.removeJsonLd('public-portfolio-breadcrumb');
    this.setRobots(null);
  }
}
