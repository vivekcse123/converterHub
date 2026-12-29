import { Type } from '@angular/core';
import { PortfolioTheme, TemplateId, resolveTemplateId } from '../models/portfolio.model';
import { MinimalThemeComponent } from '../themes/minimal/minimal-theme.component';
import { CreativeThemeComponent } from '../themes/creative/creative-theme.component';
import { ExecutiveThemeComponent } from '../themes/executive/executive-theme.component';
import { DevstudioThemeComponent } from '../themes/devstudio/devstudio-theme.component';
import { FreelanceThemeComponent } from '../themes/freelance/freelance-theme.component';

/**
 * The portfolio template registry — five templates, deliberately.
 *
 * The previous registry carried eight, several of which were the same layout in
 * a different palette, and marked three of them `isPremium` purely as a quality
 * signal while every one of them shipped under the same Pro subscription. Here
 * `tier` is load-bearing: the two free templates are usable without Pro, and
 * the three premium ones are gated by `canUseTemplate`.
 */

export type TemplateTier = 'free' | 'premium';

/** Gallery filter chips. Each value must match at least one template or the
 *  filter would produce a dishonest empty state. */
export type TemplateCategory = 'Developer' | 'Designer' | 'Freelancer' | 'Professional';

export interface PortfolioTemplateMeta {
  id: TemplateId;
  name: string;
  /** One line for the gallery card. */
  description: string;
  /** The longer pitch shown in the preview modal. */
  summary: string;
  /** "Ideal for…" — the professions this template is designed around. */
  suitedTo: string;
  component: Type<{ portfolio: unknown }>;
  tier: TemplateTier;
  categories: TemplateCategory[];
  /** What visually distinguishes this template, shown as feature bullets. */
  highlights: string[];
  /** Theme values this template was designed around. Applied when a user picks
   *  it, so the first impression is the template as its designer intended
   *  rather than the previous template's palette on a new layout. */
  defaults: Pick<PortfolioTheme,
    'paletteId' | 'accentColor' | 'secondaryColor' | 'backgroundLight' | 'backgroundDark' | 'mode' |
    'fontFamily' | 'headingFont' | 'typeScale' | 'radius' | 'buttonStyle' |
    'sectionSpacing' | 'navStyle' | 'heroLayout' | 'footerStyle' | 'layoutWidth'>;
}

export const PORTFOLIO_TEMPLATES: PortfolioTemplateMeta[] = [
  {
    id: 'minimal',
    name: 'Professional Minimal',
    description: 'Editorial whitespace, a label rail and hairline rules. No cards, no noise.',
    summary:
      'A clean professional personal site where hierarchy comes from type and whitespace rather than boxes. ' +
      'Each section is a two-column spread — a small uppercase label on the left, content on the right — ' +
      'separated by hairline rules.',
    suitedTo: 'Developers, engineers and job seekers',
    component: MinimalThemeComponent as unknown as Type<{ portfolio: unknown }>,
    tier: 'free',
    categories: ['Developer', 'Professional'],
    highlights: ['Two-column label rail', 'Hairline section rules', 'Generous whitespace', 'Portrait hero'],
    defaults: {
      paletteId: 'ink', accentColor: '#2563eb', secondaryColor: '#0ea5e9', backgroundLight: '', backgroundDark: '',
      mode: 'light', fontFamily: 'inter', headingFont: 'inter', typeScale: 'default',
      radius: 'rounded', buttonStyle: 'solid', sectionSpacing: 'default',
      navStyle: 'minimal', heroLayout: 'split', footerStyle: 'minimal', layoutWidth: 'wide',
    },
  },
  {
    id: 'creative',
    name: 'Creative Portfolio',
    description: 'Oversized display type, numbered sections and an image-led alternating gallery.',
    summary:
      'A magazine-style site built around scale and imagery. Headings break out of the content column, ' +
      'every section carries a two-digit index, and the work gallery alternates its asymmetry down the page ' +
      'so each project gets a full visual beat.',
    suitedTo: 'Designers, freelancers and creative professionals',
    component: CreativeThemeComponent as unknown as Type<{ portfolio: unknown }>,
    tier: 'free',
    categories: ['Designer', 'Freelancer'],
    highlights: ['Oversized display headings', 'Numbered section index', 'Alternating work gallery', 'Scroll reveals'],
    defaults: {
      paletteId: 'ember', accentColor: '#ea580c', secondaryColor: '#f59e0b', backgroundLight: '', backgroundDark: '',
      mode: 'light', fontFamily: 'inter', headingFont: 'poppins', typeScale: 'large',
      radius: 'rounded', buttonStyle: 'solid', sectionSpacing: 'roomy',
      navStyle: 'centered', heroLayout: 'centered', footerStyle: 'cta', layoutWidth: 'wide',
    },
  },
  {
    id: 'executive',
    name: 'Executive Pro',
    description: 'Serif masthead, small-caps rules and a year-rail career timeline.',
    summary:
      'A printed-report aesthetic for senior profiles. The hero is a centred masthead framed by double rules, ' +
      'section headings are letterspaced small caps centred between hairlines, and experience runs down a ' +
      'year rail. Nothing is rounded and nothing floats.',
    suitedTo: 'Senior professionals, consultants and managers',
    component: ExecutiveThemeComponent as unknown as Type<{ portfolio: unknown }>,
    tier: 'premium',
    categories: ['Professional'],
    highlights: ['Serif masthead', 'Year-rail timeline', 'Ruled index lists', 'Serif pull quotes'],
    defaults: {
      paletteId: 'graphite', accentColor: '#1e3a8a', secondaryColor: '#64748b', backgroundLight: '#fdfdfb', backgroundDark: '',
      mode: 'light', fontFamily: 'inter', headingFont: 'georgia', typeScale: 'default',
      radius: 'sharp', buttonStyle: 'solid', sectionSpacing: 'roomy',
      navStyle: 'solid', heroLayout: 'centered', footerStyle: 'detailed', layoutWidth: 'narrow',
    },
  },
  {
    id: 'devstudio',
    name: 'Developer Studio',
    description: 'Dark engineering surface — mono labels, bordered cells and repo-style project cards.',
    summary:
      'A technical site that reads like tooling. Section labels are monospaced source comments, content sits ' +
      'in explicit bordered cells over a faint grid, and the hero is a window chrome rendering your profile ' +
      'as JSON assembled from your own fields.',
    suitedTo: 'Software engineers and technical professionals',
    component: DevstudioThemeComponent as unknown as Type<{ portfolio: unknown }>,
    tier: 'premium',
    categories: ['Developer'],
    highlights: ['Window-chrome hero', 'Repo-style project cards', 'Tech stack matrix', 'Engineering grid'],
    defaults: {
      paletteId: 'carbon', accentColor: '#22d3ee', secondaryColor: '#34d399', backgroundLight: '', backgroundDark: '#0a0a0b',
      mode: 'dark', fontFamily: 'jetbrains-mono', headingFont: 'inter', typeScale: 'default',
      radius: 'rounded', buttonStyle: 'solid', sectionSpacing: 'default',
      navStyle: 'minimal', heroLayout: 'split', footerStyle: 'detailed', layoutWidth: 'wide',
    },
  },
  {
    id: 'freelance',
    name: 'Freelancer Studio',
    description: 'Availability pill, priced service cards and numbered case studies with outcomes.',
    summary:
      'A one-person studio site built to convert an enquiry rather than present a record. A live availability ' +
      'pill sits above a centred hero with paired CTAs, services are priced cards, and each case study leads ' +
      'with the outcome it produced.',
    suitedTo: 'Freelancers, consultants and independent professionals',
    component: FreelanceThemeComponent as unknown as Type<{ portfolio: unknown }>,
    tier: 'premium',
    categories: ['Freelancer', 'Designer'],
    highlights: ['Live availability pill', 'Priced service cards', 'Outcome-led case studies', 'Enquiry-first contact'],
    defaults: {
      paletteId: 'plum', accentColor: '#7c3aed', secondaryColor: '#db2777', backgroundLight: '', backgroundDark: '',
      mode: 'light', fontFamily: 'inter', headingFont: 'poppins', typeScale: 'default',
      radius: 'pill', buttonStyle: 'solid', sectionSpacing: 'default',
      navStyle: 'solid', heroLayout: 'centered', footerStyle: 'cta', layoutWidth: 'wide',
    },
  },
];

export const TEMPLATE_CATEGORIES: TemplateCategory[] = ['Developer', 'Designer', 'Freelancer', 'Professional'];

/** Resolves any id — including a retired v2 id like `aurora` — to live metadata. */
export function getTemplateMeta(id: string | undefined | null): PortfolioTemplateMeta {
  const resolved = resolveTemplateId(id);
  return PORTFOLIO_TEMPLATES.find(t => t.id === resolved) ?? PORTFOLIO_TEMPLATES[0];
}

/**
 * Whether a user may select a template.
 *
 * The two free templates are available to any signed-in user; the three premium
 * ones require an active Pro entitlement. The server enforces the same rule on
 * save — this is the UI half, not the security boundary.
 */
export function canUseTemplate(id: string, isPro: boolean): boolean {
  return isPro || getTemplateMeta(id).tier === 'free';
}

export const FREE_TEMPLATE_IDS: TemplateId[] =
  PORTFOLIO_TEMPLATES.filter(t => t.tier === 'free').map(t => t.id);
