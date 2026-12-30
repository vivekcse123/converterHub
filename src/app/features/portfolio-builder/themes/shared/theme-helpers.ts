import {
  AboutConfig, AchievementsConfig, BlogConfig, CertificationsConfig, ContactConfig,
  CustomConfig, EducationConfig, ExperienceConfig, HeroConfig, PortfolioData,
  PortfolioSection, PortfolioSectionType, ProjectsConfig, ResumeConfig, ServicesConfig,
  SkillsConfig, SocialConfig, TestimonialsConfig, sectionMeta,
} from '../../models/portfolio.model';

/** Only enabled sections render publicly / in preview. */
export function visibleSections(p: PortfolioData): PortfolioSection[] {
  return p.sections.filter(s => s.enabled);
}

/**
 * Enabled sections that actually have something to show.
 *
 * Templates render whatever they're given, so an enabled-but-empty section
 * used to publish as a bare heading over whitespace — the "placeholder
 * sections in final templates" the brief rules out. Filtering at render time
 * (rather than refusing to save them) keeps a half-finished section visible in
 * the editor while keeping it off the published page.
 */
export function publishedSections(p: PortfolioData): PortfolioSection[] {
  return visibleSections(p).filter(s => sectionHasContent(s));
}

export function sectionHasContent(section: PortfolioSection): boolean {
  const c: any = section.config ?? {};
  switch (section.type) {
    case 'hero':    return !!(c.headline || c.subheadline || c.photoUrl);
    case 'about':   return !!(c.body?.trim() || c.highlights?.length);
    case 'skills':  return (c.groups ?? []).some((g: any) => (g.items ?? []).length > 0);
    case 'resume':  return !!(c.fileUrl || c.resumeId);
    case 'social':  return (c.links ?? []).some((l: any) => !!l.url);
    case 'custom':  return !!(c.body?.trim() || (c.items ?? []).length);
    case 'contact': return true; // always meaningful — it carries the form/links
    default:        return (c.items ?? []).length > 0;
  }
}

/** The heading a section shows: the user's override, else the catalogue label. */
export function headingFor(section: PortfolioSection, fallback?: string): string {
  const custom = (section.config as { heading?: string })?.heading?.trim();
  return custom || fallback || sectionMeta(section.type).label;
}

/**
 * The user's explicit heading override, or '' when they haven't set one.
 *
 * Distinct from `headingFor()`, which always returns *something* by falling back
 * to the catalogue label. A template with its own editorial section title needs
 * to know whether the customer actually renamed the section, so it can show
 * their words instead of its own rather than silently overriding them.
 */
export function customHeading(section: PortfolioSection): string {
  return (section.config as { heading?: string })?.heading?.trim() || '';
}

export function initials(name: string): string {
  return (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase())
    .join('');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[\d\s\-().]{7,20}$/;
const HAS_SCHEME_RE = /^(mailto:|tel:|https?:\/\/|\/\/|#|\/)/i;

/** Users fill link fields (hero CTA, project links, socials) with whatever
 *  they type — a bare email, a phone number, or "linkedin.com/in/x" with no
 *  scheme. Without normalizing, `<a [href]>` resolves a schemeless value as
 *  a *relative* path against the current origin (e.g. "you@example.com"
 *  becomes "https://thissite.com/you@example.com", a 404 inside the app's
 *  own router) instead of navigating externally. Applied at render time so
 *  it also fixes links already saved before this existed. */
export function normalizeUrl(url: string | undefined | null): string {
  const trimmed = (url ?? '').trim();
  // Empty resolves to empty, never '#'. The old '#' sentinel rendered as a
  // live-looking link that jumped to the top of the page — the "misleading
  // clickable element" case. Callers guard with `hasUrl()` and omit the anchor
  // entirely; `PortfolioAnchorDirective` additionally drops the href attribute
  // altogether when handed an empty value, so a missed guard degrades to
  // inert text rather than a dead link.
  if (!trimmed) return '';
  if (HAS_SCHEME_RE.test(trimmed)) return trimmed;
  if (EMAIL_RE.test(trimmed)) return `mailto:${trimmed}`;
  if (PHONE_RE.test(trimmed) && /\d{7,}/.test(trimmed.replace(/\D/g, ''))) return `tel:${trimmed.replace(/[\s\-().]/g, '')}`;
  // Bare domain/path (e.g. "linkedin.com/in/alex", "github.com/alex") — treat as external.
  return `https://${trimmed}`;
}

/**
 * Whether a user-supplied link field has a usable destination.
 *
 * Templates guard every optional anchor on this rather than on the *label*.
 * Guarding on the label alone is what produced dead CTAs: a hero with
 * "View my work" typed in and the URL left blank still rendered an anchor.
 */
export function hasUrl(url: string | undefined | null): boolean {
  return normalizeUrl(url).length > 0;
}

/** Digits-only phone for a wa.me deep link; empty when not usable. */
export function whatsappLink(raw: string | undefined | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  return digits.length >= 8 ? `https://wa.me/${digits}` : '';
}

export interface SocialLinkMeta { key: string; url: string; label: string; icon: string; }

/** 24x24 stroked path data, so templates never depend on an icon font. */
const SOCIAL_ICONS: Record<string, string> = {
  github: 'M9 19c-5 1.5-5-2.5-7-3m14 6v-3.9a3.4 3.4 0 00-.9-2.6c3-.3 6.2-1.5 6.2-6.7A5.2 5.2 0 0019.9 5a4.9 4.9 0 00-.1-3.6s-1.1-.3-3.7 1.4a12.7 12.7 0 00-6.8 0C6.7 1.1 5.6 1.4 5.6 1.4A4.9 4.9 0 005.5 5a5.2 5.2 0 00-1.4 3.6c0 5.2 3.2 6.4 6.2 6.7a3.4 3.4 0 00-.9 2.6V22',
  linkedin: 'M4 9h4v12H4zM6 3.5a2.2 2.2 0 110 4.4 2.2 2.2 0 010-4.4zM12 21V9h3.8v1.7A4.3 4.3 0 0119.5 9c2.8 0 4.5 1.8 4.5 5.3V21h-4v-6c0-1.6-.6-2.6-2-2.6S16 13.5 16 15v6z',
  twitter: 'M22 4.5a8.4 8.4 0 01-2.4.7 4.2 4.2 0 001.8-2.3 8.3 8.3 0 01-2.6 1A4.1 4.1 0 0011.7 7a11.7 11.7 0 01-8.5-4.3 4.1 4.1 0 001.3 5.5A4 4 0 012.6 7.7v.1a4.1 4.1 0 003.3 4 4.1 4.1 0 01-1.9.1 4.1 4.1 0 003.8 2.9A8.3 8.3 0 012 16.5a11.7 11.7 0 006.3 1.9c7.6 0 11.7-6.3 11.7-11.7v-.5A8.3 8.3 0 0022 4.5z',
  website: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3.5 9h17M3.5 15h17M12 3a14 14 0 000 18 14 14 0 000-18z',
  youtube: 'M22 12s0-3.4-.4-5a2.6 2.6 0 00-1.8-1.8C18.1 4.8 12 4.8 12 4.8s-6.1 0-7.8.4A2.6 2.6 0 002.4 7C2 8.6 2 12 2 12s0 3.4.4 5a2.6 2.6 0 001.8 1.8c1.7.4 7.8.4 7.8.4s6.1 0 7.8-.4A2.6 2.6 0 0021.6 17c.4-1.6.4-5 .4-5zM10 15.2V8.8l5.2 3.2z',
  instagram: 'M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zM12 8a4 4 0 100 8 4 4 0 000-8zM17.5 6.5h.01',
  dribbble: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5 7.5c3.5 3 8.5 4 13.5 2.8M3.5 14c4-1.3 8.5-.7 11.8 2.3M9 3.8c3 3.8 5 8.6 5.6 13.9',
  behance: 'M2 6h6.5a3 3 0 010 6H2zM2 12h7a3.2 3.2 0 010 6H2zM14.5 8.5H22M14 13.5c0 2.5 1.7 4.5 4 4.5a3.8 3.8 0 003.5-2M14 13.5c0-2.5 1.7-4.5 4-4.5s4 2 4 4.5z',
};

export function socialIcon(key: string): string {
  return SOCIAL_ICONS[key] ?? SOCIAL_ICONS['website'];
}

const SOCIAL_ORDER: { key: keyof NonNullable<PortfolioData['social']>; label: string }[] = [
  { key: 'github', label: 'GitHub' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'twitter', label: 'Twitter' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'dribbble', label: 'Dribbble' },
  { key: 'behance', label: 'Behance' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'website', label: 'Website' },
];

/** Profile-level socials, plus anything added in a dedicated Social section. */
export function socialLinks(p: PortfolioData): SocialLinkMeta[] {
  const s = p.social ?? {};
  const out: SocialLinkMeta[] = [];
  for (const { key, label } of SOCIAL_ORDER) {
    const value = s[key];
    if (value) out.push({ key, url: normalizeUrl(value), label, icon: socialIcon(key) });
  }
  const section = p.sections.find(sec => sec.type === 'social' && sec.enabled);
  for (const link of ((section?.config as SocialConfig)?.links ?? [])) {
    if (!link.url) continue;
    const key = (link.platform || 'website').toLowerCase();
    if (out.some(o => o.key === key)) continue;
    out.push({ key, url: normalizeUrl(link.url), label: link.label || link.platform || 'Link', icon: socialIcon(key) });
  }
  return out;
}

// ─── Config narrowing ───────────────────────────────────────────────────────
// Each section's `type` discriminant guarantees its `config` shape (set by
// `createDefaultSection` or the server), so these casts are safe and keep the
// five template components free of repeated narrowing boilerplate.

/**
 * Guarantees the array properties a template iterates or measures.
 *
 * `PortfolioSection.config` is `Mixed` in Mongo and `sanitizeSections()` on the
 * server stores whatever object it is handed, with no per-type normalisation.
 * The TypeScript interfaces declare `bullets`, `tags`, `highlights`, `items`
 * and `groups` as required, so `tsc` is satisfied and nothing warns — but a
 * section saved without one is accepted, stored, and then throws
 * `Cannot read properties of undefined (reading 'length')` at render time.
 *
 * Because the templates render sections in one `@for`, that throw aborts the
 * whole loop: every section *below* the malformed one disappears, and so do the
 * footer, the contact links and the platform credit. A single missing array
 * silently truncates the page. Found with a services item lacking `bullets`.
 *
 * Normalising here rather than at ~60 call sites keeps the five templates free
 * of defensive noise, and `?? []` is also what `sectionHasContent()` above
 * already does — this makes the rest of the render agree with it.
 *
 * The identity fast-path matters: these run inside template expressions, so
 * returning the original object whenever nothing is missing avoids allocating a
 * fresh array on every change-detection pass.
 */
const arr = <T>(v: T[] | undefined | null): T[] => (Array.isArray(v) ? v : []);

/**
 * `unknown`-in / `unknown`-out by design: the input really is untyped (Mongo
 * `Mixed`), and each caller re-asserts the config interface it expects. Typing
 * the item generically would need an index signature the interfaces don't have.
 */
function withItems(config: unknown, fix?: (item: any) => any): unknown {
  const c = (config ?? {}) as { items?: unknown[] };
  const items = arr(c.items);
  if (!fix) return items === c.items ? c : { ...(c as object), items };
  let changed = items !== c.items;
  const fixed = items.map(item => {
    const next = fix(item);
    if (next !== item) changed = true;
    return next;
  });
  return changed ? { ...(c as object), items: fixed } : c;
}

/** Adds a missing `bullets`/`tags` array to a list item, leaving it alone otherwise. */
const withList = (key: string) => (item: any) =>
  (item && Array.isArray(item[key])) ? item : { ...(item ?? {}), [key]: [] };

export const cfg = {
  hero:           (s: PortfolioSection) => s.config as HeroConfig,
  about:          (s: PortfolioSection) => {
    const c = (s.config ?? {}) as AboutConfig;
    return Array.isArray(c.highlights) ? c : { ...c, highlights: [] };
  },
  skills:         (s: PortfolioSection) => {
    const c = (s.config ?? {}) as SkillsConfig;
    const groups = arr(c.groups);
    const ok = groups === c.groups && groups.every(g => Array.isArray(g?.items));
    return ok ? c : { ...c, groups: groups.map(g => (Array.isArray(g?.items) ? g : { ...g, items: [] })) };
  },
  experience:     (s: PortfolioSection) => withItems(s.config, withList('bullets')) as ExperienceConfig,
  education:      (s: PortfolioSection) => withItems(s.config) as EducationConfig,
  projects:       (s: PortfolioSection) => withItems(s.config, withList('tags')) as ProjectsConfig,
  services:       (s: PortfolioSection) => withItems(s.config, withList('bullets')) as ServicesConfig,
  achievements:   (s: PortfolioSection) => withItems(s.config) as AchievementsConfig,
  certifications: (s: PortfolioSection) => withItems(s.config) as CertificationsConfig,
  testimonials:   (s: PortfolioSection) => withItems(s.config) as TestimonialsConfig,
  resume:         (s: PortfolioSection) => s.config as ResumeConfig,
  blog:           (s: PortfolioSection) => withItems(s.config) as BlogConfig,
  contact:        (s: PortfolioSection) => s.config as ContactConfig,
  social:         (s: PortfolioSection) => {
    const c = (s.config ?? {}) as SocialConfig;
    return Array.isArray(c.links) ? c : { ...c, links: [] };
  },
  custom:         (s: PortfolioSection) => withItems(s.config) as CustomConfig,
};

/** Nav labels for the in-page anchor menu, skipping sections that aren't
 *  destinations (hero is the top of the page, social is a link row). */
const NAV_EXCLUDED: PortfolioSectionType[] = ['hero', 'social', 'resume'];

/**
 * A nav bar is a shortlist, not a table of contents.
 *
 * With every section enabled this produced 13 cramped items that wrapped to two
 * lines on a laptop and truncated mid-word. Capping it keeps the bar usable; the
 * sections below the cap are still reachable by scrolling, and the customer
 * controls which ones make the cut by reordering them, which the section list
 * already supports via drag-and-drop.
 */
const MAX_NAV_ITEMS = 6;

export interface NavTarget { id: string; label: string; }

export function navTargets(p: PortfolioData): NavTarget[] {
  return publishedSections(p)
    .filter(s => !NAV_EXCLUDED.includes(s.type))
    // A custom section with no heading of its own would appear as the
    // catalogue label "Custom Section", which tells a visitor nothing.
    .filter(s => s.type !== 'custom' || !!(s.config as { heading?: string })?.heading?.trim())
    .slice(0, MAX_NAV_ITEMS)
    .map(s => ({ id: s.id, label: shortNavLabel(headingFor(s)) }));
}

/**
 * Where a nav/hero "contact me" action should point.
 *
 * Returns the real id of the live contact section rather than a hardcoded
 * "#contact", which only ever resolved on templates that happened to wrap their
 * contact block in a literal `id="contact"`. Empty when there is no contact
 * section, so a caller can omit the action entirely instead of linking nowhere.
 */
export function contactAnchor(p: PortfolioData): string {
  const section = publishedSections(p).find(s => s.type === 'contact');
  return section ? `#${section.id}` : '';
}

/** Long catalogue labels ("Projects & Case Studies") are fine in the editor but
 *  wreck a nav bar, so the menu uses a trimmed form. */
function shortNavLabel(label: string): string {
  const first = label.split(/\s*[&/]\s*/)[0].trim();
  return first.length >= 3 ? first : label;
}

export function formatDateRange(start?: string, end?: string, current?: boolean): string {
  const from = (start ?? '').trim();
  const to = current ? 'Present' : (end ?? '').trim();
  if (!from && !to) return '';
  if (!from) return to;
  if (!to) return from;
  return `${from} to ${to}`;
}
