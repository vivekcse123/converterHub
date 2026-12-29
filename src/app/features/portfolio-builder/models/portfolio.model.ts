import { environment } from 'src/environments/environment';

/**
 * Portfolio data model (v3).
 *
 * v2 shipped 8 section types and a theme object that was really just "accent
 * colour + font + dark toggle". v3 widens both: 15 content section types so a
 * portfolio can be a real personal website rather than a styled resume, and a
 * theme object that carries enough design tokens for the appearance panel to
 * be meaningful without exposing raw CSS.
 *
 * Everything added here is optional or defaulted, and `mapServerPortfolio`
 * back-fills it, so v2 documents already in Mongo keep loading unchanged.
 */

export type PortfolioSectionType =
  | 'hero' | 'about' | 'skills' | 'experience' | 'education'
  | 'projects' | 'services' | 'achievements' | 'certifications'
  | 'testimonials' | 'resume' | 'blog' | 'contact' | 'social' | 'custom';

/** The image-upload endpoint returns a host-relative path (`/portfolio-media/...`).
 *  In dev the frontend (4200) and backend (3000) are different origins, so that
 *  path must be resolved against the API's origin, not the current page's. */
const BACKEND_ORIGIN = environment.apiUrl.replace(/\/api\/?$/, '');

export function resolveMediaUrl(url: string | undefined | null): string {
  if (!url) return '';
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) return url;
  return `${BACKEND_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

// ─── Section catalogue ──────────────────────────────────────────────────────

export interface SectionTypeMeta {
  type: PortfolioSectionType;
  label: string;
  /** One line shown in the "add section" picker so users know what they're adding. */
  blurb: string;
  /** Inline SVG path data (24x24 viewBox, stroked) — no emoji in the new UI. */
  icon: string;
  /** Singular sections can only exist once; the picker greys them out when present. */
  singular: boolean;
}

export const SECTION_CATALOGUE: SectionTypeMeta[] = [
  { type: 'hero', label: 'Hero', blurb: 'Your name, role and the first impression', singular: true,
    icon: 'M4 5h16M4 12h10M4 19h7' },
  { type: 'about', label: 'About Me', blurb: 'A short story about who you are', singular: true,
    icon: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.6-6 8-6s8 2 8 6' },
  { type: 'skills', label: 'Skills & Expertise', blurb: 'Grouped capabilities and tools', singular: false,
    icon: 'M12 3l2.5 5.5L20 10l-4 4 1 6-5-2.8L7 20l1-6-4-4 5.5-1.5z' },
  { type: 'experience', label: 'Work Experience', blurb: 'Roles, companies and what you shipped', singular: false,
    icon: 'M3 8h18v12H3zM9 8V5a2 2 0 012-2h2a2 2 0 012 2v3' },
  { type: 'education', label: 'Education', blurb: 'Degrees, schools and coursework', singular: false,
    icon: 'M12 4L2 9l10 5 10-5-10-5zM5 11v5c0 1.5 3 3 7 3s7-1.5 7-3v-5' },
  { type: 'projects', label: 'Projects & Case Studies', blurb: 'Your best work, with images and links', singular: false,
    icon: 'M3 6h7l2 2h9v11H3zM3 6V5h7' },
  { type: 'services', label: 'Services', blurb: 'What you offer and how you charge', singular: false,
    icon: 'M12 2l3 5 5 1-4 4 1 6-5-3-5 3 1-6-4-4 5-1z' },
  { type: 'achievements', label: 'Achievements & Awards', blurb: 'Recognition, wins and milestones', singular: false,
    icon: 'M8 21h8M12 17v4M12 17a5 5 0 005-5V4H7v8a5 5 0 005 5zM17 6h3v2a3 3 0 01-3 3M7 6H4v2a3 3 0 003 3' },
  { type: 'certifications', label: 'Certifications', blurb: 'Credentials with verification links', singular: false,
    icon: 'M12 15a5 5 0 100-10 5 5 0 000 10zM9 14l-1 7 4-2 4 2-1-7' },
  { type: 'testimonials', label: 'Testimonials', blurb: 'What clients and colleagues say', singular: false,
    icon: 'M21 15a2 2 0 01-2 2H8l-5 4V5a2 2 0 012-2h14a2 2 0 012 2z' },
  { type: 'resume', label: 'Resume / CV', blurb: 'A downloadable CV button', singular: true,
    icon: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6M12 18v-7m0 7l-2.5-2.5M12 18l2.5-2.5' },
  { type: 'blog', label: 'Blog & Articles', blurb: 'Writing you want to surface', singular: false,
    icon: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5' },
  { type: 'contact', label: 'Contact', blurb: 'Enquiry form and ways to reach you', singular: true,
    icon: 'M4 5h16v14H4zM4 6l8 6 8-6' },
  { type: 'social', label: 'Social Links', blurb: 'A dedicated row of profile links', singular: true,
    icon: 'M18 8a3 3 0 100-6 3 3 0 000 6zM6 15a3 3 0 100-6 3 3 0 000 6zM18 22a3 3 0 100-6 3 3 0 000 6zM8.6 13.5l6.8 3.9M15.4 6.6L8.6 10.5' },
  { type: 'custom', label: 'Custom Section', blurb: 'Anything else — free text or cards', singular: false,
    icon: 'M12 5v14M5 12h14' },
];

export const SECTION_LABELS: Record<PortfolioSectionType, string> =
  SECTION_CATALOGUE.reduce((acc, m) => { acc[m.type] = m.label; return acc; },
    {} as Record<PortfolioSectionType, string>);

export function sectionMeta(type: PortfolioSectionType): SectionTypeMeta {
  return SECTION_CATALOGUE.find(m => m.type === type) ?? SECTION_CATALOGUE[0];
}

/** Section types the user can add from the picker — everything except the hero,
 *  which is created with the portfolio and can never be removed. */
export const ADDABLE_SECTION_TYPES: PortfolioSectionType[] =
  SECTION_CATALOGUE.filter(m => m.type !== 'hero').map(m => m.type);

// ─── Section configs ────────────────────────────────────────────────────────

/** Every config carries an optional `heading`; when blank the template falls
 *  back to its own default label, so users never see an empty section title. */
interface BaseConfig { heading?: string; }

export interface HeroConfig extends BaseConfig {
  headline: string;
  subheadline: string;
  photoUrl: string;
  coverUrl?: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryCtaLabel?: string;
  secondaryCtaUrl?: string;
  resumeCtaEnabled: boolean;
  /** Freelancer-style "available for work" pill. Empty string = hidden. */
  availability?: string;
  locationLabel?: string;
}

export interface AboutConfig extends BaseConfig {
  body: string;
  highlights: string[];
  imageUrl?: string;
}

export interface SkillItem { name: string; level?: 'beginner' | 'intermediate' | 'advanced' | 'expert'; }
export interface SkillGroup { id: string; label: string; items: SkillItem[]; }
export interface SkillsConfig extends BaseConfig { groups: SkillGroup[]; }

export interface ExperienceItem {
  id: string; role: string; company: string; location?: string;
  startDate: string; endDate: string; current: boolean; bullets: string[];
}
export interface ExperienceConfig extends BaseConfig { items: ExperienceItem[]; }

export interface EducationItem {
  id?: string; institution: string; degree: string; field: string;
  startDate: string; endDate: string; grade?: string;
}
export interface EducationConfig extends BaseConfig { items: EducationItem[]; }

export interface ProjectItem {
  id?: string; title: string; description: string; imageUrl?: string;
  url?: string; githubUrl?: string; tags: string[]; featured: boolean;
  /** Case-study extras — rendered by templates that support a richer project card. */
  role?: string; year?: string; outcome?: string;
}
export interface ProjectsConfig extends BaseConfig { items: ProjectItem[]; }

export interface ServiceItem {
  id?: string; title: string; description: string; priceFrom?: string; bullets: string[];
}
export interface ServicesConfig extends BaseConfig { items: ServiceItem[]; }

export interface AchievementItem {
  id?: string; title: string; issuer?: string; date?: string; description?: string;
}
export interface AchievementsConfig extends BaseConfig { items: AchievementItem[]; }

export interface CertificationItem {
  id?: string; name: string; issuer: string; issueDate?: string;
  credentialId?: string; credentialUrl?: string;
}
export interface CertificationsConfig extends BaseConfig { items: CertificationItem[]; }

export interface TestimonialItem {
  id?: string; quote: string; author: string; role: string; avatarUrl?: string;
}
export interface TestimonialsConfig extends BaseConfig { items: TestimonialItem[]; }

export interface ResumeConfig extends BaseConfig {
  description?: string;
  /** Uploaded PDF URL, or the public slug of a resume built in the Resume Builder. */
  fileUrl?: string;
  resumeId?: string;
  buttonLabel: string;
}

export interface BlogItem {
  id?: string; title: string; excerpt?: string; url: string; date?: string; coverUrl?: string;
}
export interface BlogConfig extends BaseConfig { items: BlogItem[]; }

export interface ContactConfig extends BaseConfig {
  intro?: string;
  showEmail: boolean; showPhone: boolean; showLocation: boolean; showSocial: boolean;
  /** Renders the real enquiry form wired to POST /api/public/portfolio/:username/contact. */
  showForm: boolean;
  whatsapp?: string;
  ctaLabel: string;
}

export interface SocialLinkItem { id?: string; platform: string; url: string; label?: string; }
export interface SocialConfig extends BaseConfig { links: SocialLinkItem[]; }

export interface CustomItem { id?: string; title: string; description: string; }
export interface CustomConfig extends BaseConfig {
  layout: 'text' | 'cards' | 'stats';
  body: string;
  items: CustomItem[];
}

export type PortfolioSectionConfig =
  | HeroConfig | AboutConfig | SkillsConfig | ExperienceConfig | EducationConfig
  | ProjectsConfig | ServicesConfig | AchievementsConfig | CertificationsConfig
  | TestimonialsConfig | ResumeConfig | BlogConfig | ContactConfig | SocialConfig | CustomConfig;

/** Per-block visual overrides set from the appearance panel. All optional — an
 *  unset property means "use the active template's default for this block". */
export interface PortfolioBlockStyle {
  padding?: 'compact' | 'cozy' | 'spacious';
  background?: 'none' | 'surface' | 'accent-tint' | 'contrast';
  align?: 'left' | 'center';
  animation?: 'none' | 'fade-up' | 'fade-in';
}

export interface PortfolioSection<T = PortfolioSectionConfig> {
  id: string;
  type: PortfolioSectionType;
  enabled: boolean;
  config: T;
  style: PortfolioBlockStyle;
}

// ─── Theme / design tokens ──────────────────────────────────────────────────

export type FontId = 'inter' | 'poppins' | 'georgia' | 'jetbrains-mono';

export interface PortfolioTheme {
  templateId: string;
  /** Id of the curated palette applied last, so the picker can show it selected.
   *  Editing any individual colour clears it to 'custom'. */
  paletteId: string;
  accentColor: string;
  secondaryColor?: string;
  /**
   * Page background, stored per appearance mode.
   *
   * These are separate slots because a single `backgroundColor` was
   * mode-independent: flipping a dark template to Light kept its near-black
   * background while the foregrounds recomputed toward black, producing an
   * unreadable page. The appearance toggle now swaps the background with it.
   * Empty means "use the template default for that mode".
   */
  backgroundLight?: string;
  backgroundDark?: string;
  /** @deprecated v3.0 single-slot background. Read only by `normalizeTheme`,
   *  which migrates it into the slot matching the document's stored mode. */
  backgroundColor?: string;
  fontFamily: FontId;
  headingFont?: FontId;
  typeScale: 'compact' | 'default' | 'large';
  mode: 'light' | 'dark';
  layoutWidth: 'narrow' | 'wide';
  radius: 'sharp' | 'rounded' | 'pill';
  buttonStyle: 'solid' | 'outline' | 'soft';
  sectionSpacing: 'compact' | 'default' | 'roomy';
  navStyle: 'minimal' | 'solid' | 'centered' | 'hidden';
  heroLayout: 'split' | 'centered' | 'stacked';
  footerStyle: 'minimal' | 'detailed' | 'cta';
  glassEffect: boolean;
}

export const DEFAULT_THEME: PortfolioTheme = {
  templateId: 'minimal',
  paletteId: 'ink',
  accentColor: '#2563eb',
  secondaryColor: '#0ea5e9',
  backgroundLight: '',
  backgroundDark: '',
  backgroundColor: '',
  fontFamily: 'inter',
  headingFont: 'inter',
  typeScale: 'default',
  mode: 'light',
  layoutWidth: 'wide',
  radius: 'rounded',
  buttonStyle: 'solid',
  sectionSpacing: 'default',
  navStyle: 'minimal',
  heroLayout: 'split',
  footerStyle: 'minimal',
  glassEffect: false,
};

export interface PortfolioSocial {
  linkedin?: string; github?: string; twitter?: string; website?: string;
  youtube?: string; instagram?: string; dribbble?: string; behance?: string;
}

export interface PortfolioSeo {
  metaTitle?: string;
  metaDescription?: string;
  /** Social sharing image; falls back to the hero photo when blank. */
  ogImageUrl?: string;
  /** Opt out of search indexing even while published. */
  noIndex?: boolean;
}

export interface PortfolioData {
  _id?: string;
  username: string;
  isPublic: boolean;
  status: 'draft' | 'published';
  displayName?: string;
  tagline?: string;
  about?: string;
  photoUrl?: string;
  location?: string;
  email?: string;
  phone?: string;
  social?: PortfolioSocial;
  pinnedResumeId?: string;
  metaTitle?: string;
  metaDescription?: string;
  ogImageUrl?: string;
  noIndex?: boolean;
  sections: PortfolioSection[];
  theme: PortfolioTheme;
  views?: number;
  publishedAt?: string;
  updatedAt?: string;
  /** True when the draft differs from the published snapshot — drives the
   *  "you have unpublished changes" state in the dashboard. Server-computed. */
  hasUnpublishedChanges?: boolean;
}

let uidCounter = 0;
export function uid(prefix = 'sec'): string {
  uidCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${uidCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

// ─── Defaults ───────────────────────────────────────────────────────────────

/** A brand-new section of each type. Deliberately empty of content (no fake
 *  placeholder copy that users then have to hunt down and delete) but complete
 *  in shape, so every template can render it without optional-chaining soup. */
export function createDefaultSection(type: PortfolioSectionType): PortfolioSection {
  const id = uid(type);
  const base = { id, type, enabled: true, style: {} as PortfolioBlockStyle };
  switch (type) {
    case 'hero':
      return { ...base, config: { headline: '', subheadline: '', photoUrl: '', coverUrl: '', ctaLabel: '', ctaUrl: '', secondaryCtaLabel: '', secondaryCtaUrl: '', resumeCtaEnabled: false, availability: '', locationLabel: '' } as HeroConfig };
    case 'about':
      return { ...base, config: { body: '', highlights: [], imageUrl: '' } as AboutConfig };
    case 'skills':
      return { ...base, config: { groups: [{ id: uid('grp'), label: 'Core skills', items: [] }] } as SkillsConfig };
    case 'experience':
      return { ...base, config: { items: [] } as ExperienceConfig };
    case 'education':
      return { ...base, config: { items: [] } as EducationConfig };
    case 'projects':
      return { ...base, config: { items: [] } as ProjectsConfig };
    case 'services':
      return { ...base, config: { items: [] } as ServicesConfig };
    case 'achievements':
      return { ...base, config: { items: [] } as AchievementsConfig };
    case 'certifications':
      return { ...base, config: { items: [] } as CertificationsConfig };
    case 'testimonials':
      return { ...base, config: { items: [] } as TestimonialsConfig };
    case 'resume':
      return { ...base, config: { description: '', fileUrl: '', resumeId: '', buttonLabel: 'Download CV' } as ResumeConfig };
    case 'blog':
      return { ...base, config: { items: [] } as BlogConfig };
    case 'contact':
      return { ...base, config: { intro: '', showEmail: true, showPhone: false, showLocation: true, showSocial: true, showForm: true, whatsapp: '', ctaLabel: 'Send message' } as ContactConfig };
    case 'social':
      return { ...base, config: { links: [] } as SocialConfig };
    case 'custom':
      return { ...base, config: { layout: 'text', body: '', items: [] } as CustomConfig };
  }
}

/** The Hero section's config is the source of truth for display name/tagline. */
export function getHeroConfig(p: PortfolioData): HeroConfig | undefined {
  return p.sections.find(s => s.type === 'hero')?.config as HeroConfig | undefined;
}

export function getDisplayName(p: PortfolioData): string {
  return getHeroConfig(p)?.headline || p.displayName || p.username;
}

export function getTagline(p: PortfolioData): string {
  return getHeroConfig(p)?.subheadline || p.tagline || '';
}

export function getProfilePhoto(p: PortfolioData): string {
  return getHeroConfig(p)?.photoUrl || p.photoUrl || '';
}

// ─── Server mapping / migration ─────────────────────────────────────────────

/**
 * v2 shipped eight templates; v3 ships five. Rather than stranding anyone on a
 * template whose component no longer exists, each retired id maps to its
 * closest surviving relative — the content is untouched, only the skin moves.
 */
const LEGACY_TEMPLATE_MAP: Record<string, string> = {
  aurora: 'minimal',
  folio: 'minimal',
  classic: 'executive',
  lumen: 'executive',
  noir: 'devstudio',
  terminal: 'devstudio',
  studio: 'creative',
  pulse: 'freelance',
};

export const TEMPLATE_IDS = ['minimal', 'creative', 'executive', 'devstudio', 'freelance'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export function resolveTemplateId(id: string | undefined | null): TemplateId {
  if (!id) return 'minimal';
  if ((TEMPLATE_IDS as readonly string[]).includes(id)) return id as TemplateId;
  return (LEGACY_TEMPLATE_MAP[id] as TemplateId) ?? 'minimal';
}

/** Fills in fields newer schema versions added, for documents saved before they existed. */
function normalizeSections(raw: any[]): PortfolioSection[] {
  return (raw ?? [])
    .filter((s: any) => s && typeof s.type === 'string')
    .map((s: any) => ({
      id: s.id ?? uid(s.type),
      type: s.type,
      enabled: s.enabled !== false,
      style: s.style ?? {},
      config: s.config ?? {},
    }));
}

function normalizeTheme(raw: any): PortfolioTheme {
  const merged = { ...DEFAULT_THEME, ...(raw ?? {}) };
  merged.templateId = resolveTemplateId(merged.templateId);

  // Migrate the retired single-slot background into the slot for the mode the
  // document was saved in. Without this, a v3.0 portfolio with a custom
  // background would silently lose it on first load.
  if (merged.backgroundColor && !merged.backgroundLight && !merged.backgroundDark) {
    if (merged.mode === 'dark') merged.backgroundDark = merged.backgroundColor;
    else merged.backgroundLight = merged.backgroundColor;
  }
  merged.backgroundColor = '';

  // v2 had no `paletteId`; anything migrated in keeps its colours but is
  // reported as a custom palette rather than falsely matching a preset.
  if (!raw?.paletteId) merged.paletteId = 'custom';
  return merged;
}

/** Maps a raw API portfolio document to the frontend PortfolioData shape, reading either the `draft` or `published` snapshot. */
export function mapServerPortfolio(doc: any, blobKey: 'draft' | 'published' = 'draft'): PortfolioData {
  const blob = doc[blobKey] ?? {};
  const pick = <T>(key: string): T => (blob[key] ?? doc[key]) as T;
  return {
    _id: doc._id,
    username: doc.username ?? blob.username ?? '',
    isPublic: !!doc.isPublic,
    status: doc.status ?? 'draft',
    displayName: pick('displayName'),
    tagline: pick('tagline'),
    about: pick('about'),
    photoUrl: pick('photoUrl'),
    location: pick('location'),
    email: pick('email'),
    phone: pick('phone'),
    social: pick('social') ?? {},
    pinnedResumeId: pick('pinnedResumeId'),
    metaTitle: pick('metaTitle'),
    metaDescription: pick('metaDescription'),
    ogImageUrl: pick('ogImageUrl'),
    noIndex: !!pick('noIndex'),
    sections: normalizeSections(blob.sections ?? doc.sections ?? []),
    theme: normalizeTheme(blob.theme ?? doc.theme),
    views: doc.views,
    publishedAt: doc.publishedAt,
    updatedAt: doc.updatedAt,
    hasUnpublishedChanges: doc.hasUnpublishedChanges,
  };
}

export function createBlankPortfolio(): PortfolioData {
  return {
    username: '',
    // Matches the backend schema default — the "Publish" button only ever
    // copies draft → published, it doesn't separately flip this flag, so it
    // must already be true or a freshly published portfolio stays invisible.
    isPublic: true,
    status: 'draft',
    social: {},
    sections: [
      createDefaultSection('hero'),
      createDefaultSection('about'),
      createDefaultSection('skills'),
      createDefaultSection('experience'),
      createDefaultSection('projects'),
      createDefaultSection('contact'),
    ],
    theme: { ...DEFAULT_THEME },
  };
}
