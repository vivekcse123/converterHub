import { IconName } from './icon-paths.data';
import { TOOLS } from '../../core/models/tool.model';

/**
 * Command palette registry — the single source of truth for what Cmd/Ctrl+K
 * can reach, shared verbatim by the customer dashboard and the admin panel.
 *
 * Everything here is a REAL destination or a REAL action. Nothing in this
 * file may describe a page that does not exist: a command that 404s or
 * silently no-ops is worse than one that was never offered, because the
 * palette is the one surface people trust to know the whole app.
 *
 * Scope-specific data lives in two arrays, not two components — see
 * `CommandPaletteService`, which picks the array by route and then filters
 * it by what the signed-in user is actually allowed to reach.
 */

export type CommandGroup = 'Pinned' | 'Recent' | 'Navigation' | 'Create' | 'Tools' | 'Actions';

/** Render order when nothing has been typed. A query re-orders groups by score. */
export const COMMAND_GROUP_ORDER: readonly CommandGroup[] = [
  'Pinned', 'Recent', 'Navigation', 'Create', 'Tools', 'Actions',
];

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon: IconName;
  group: CommandGroup;
  /**
   * Absolute app route, query string included. Omitted only when `run` does
   * the work instead (theme toggle, sign out, "create and open a new
   * resume" — things a URL cannot express).
   */
  route?: string;
  /** Side-effecting command. Runs after the palette closes. */
  run?: () => void;
  /** Extra match terms that never render. Where most of the search quality lives. */
  keywords?: string[];
  /** Destination sits behind `proGuard`; free users get a Pro hint and land on /pricing. */
  pro?: boolean;
  /** Admin scope: visible when the admin holds AT LEAST ONE of these permissions. */
  permissions?: string[];
  /** Dynamic rows (a specific resume, a specific conversion) opt out of pinning. */
  pinnable?: boolean;
  /** Short trailing tag, e.g. the output format of a converter. */
  meta?: string;
}

// ── Customer dashboard ──────────────────────────────────────────────────────

const DASHBOARD_NAVIGATION: CommandItem[] = [
  {
    id: 'nav-dashboard', label: 'Dashboard', group: 'Navigation', icon: 'dashboard',
    route: '/dashboard', description: 'Usage, recent work and account overview',
    keywords: ['home', 'overview', 'start', 'workspace'],
  },
  {
    id: 'nav-job-tracker', label: 'Job Tracker', group: 'Navigation', icon: 'briefcase',
    route: '/dashboard/job-tracker', description: 'Applications, interviews and offers', pro: true,
    keywords: ['applications', 'applied', 'interview', 'offer', 'pipeline', 'jobs'],
  },
  {
    id: 'nav-billing', label: 'Billing & Subscription', group: 'Navigation', icon: 'credit-card',
    route: '/dashboard/billing', description: 'Plan, invoices and payment history',
    keywords: ['subscription', 'invoice', 'receipt', 'payment', 'plan', 'renew', 'cancel', 'refund'],
  },
  {
    id: 'nav-settings', label: 'Settings', group: 'Navigation', icon: 'settings',
    route: '/dashboard/settings', description: 'Profile, password and appearance',
    keywords: ['account', 'profile', 'password', 'email', 'theme', 'preferences'],
  },
  {
    id: 'nav-resume-builder', label: 'Resume Builder', group: 'Navigation', icon: 'file-text',
    route: '/resume-builder', description: 'Write and edit your resume with a live preview',
    keywords: ['cv', 'editor', 'build', 'write', 'curriculum vitae'],
  },
  {
    id: 'nav-resume-templates', label: 'Resume Templates', group: 'Navigation', icon: 'grid',
    route: '/resume-templates', description: 'Browse 77 ATS-friendly designs',
    keywords: ['cv templates', 'designs', 'gallery', 'layouts', 'themes'],
  },
  {
    id: 'nav-portfolio-builder', label: 'Portfolio Builder', group: 'Navigation', icon: 'layout-grid',
    route: '/portfolio', description: 'Design your personal portfolio site', pro: true,
    keywords: ['website', 'personal site', 'sections', 'blocks', 'editor'],
  },
  {
    id: 'nav-portfolio-manage', label: 'Portfolio Management', group: 'Navigation', icon: 'globe',
    route: '/portfolio', description: 'Publishing, username and visibility settings', pro: true,
    keywords: ['publish', 'unpublish', 'username', 'url', 'visibility', 'live site', 'share'],
  },
  {
    id: 'nav-tools', label: 'File Conversion Tools', group: 'Navigation', icon: 'refresh',
    route: '/tools', description: 'Every converter in one place',
    keywords: ['converters', 'convert', 'files', 'all tools'],
  },
  {
    id: 'nav-pdf-tools', label: 'PDF Tools', group: 'Navigation', icon: 'file-text',
    route: '/tools?category=pdf', description: 'Merge, split, sign, protect and convert PDFs',
    keywords: ['pdf', 'merge', 'split', 'compress', 'sign', 'watermark', 'protect'],
  },
  {
    id: 'nav-image-tools', label: 'Image Tools', group: 'Navigation', icon: 'image',
    route: '/tools?category=image', description: 'Resize, compress, convert and remove backgrounds',
    keywords: ['image', 'photo', 'picture', 'jpg', 'png', 'webp', 'heic', 'resize'],
  },
  {
    id: 'nav-ats', label: 'AI Resume Review', group: 'Navigation', icon: 'sparkles',
    route: '/ats-resume-checker', description: 'Section-by-section ATS score with exact fixes',
    keywords: ['ats', 'score', 'review', 'analysis', 'checker', 'feedback', 'ai'],
  },
  {
    id: 'nav-cover-letter', label: 'Cover Letter Generator', group: 'Navigation', icon: 'send',
    route: '/resume-builder/cover-letter', description: 'AI cover letter drafted from your resume', pro: true,
    keywords: ['cover letter', 'letter', 'application', 'ai', 'motivation'],
  },
  {
    id: 'nav-biodata', label: 'Biodata Maker', group: 'Navigation', icon: 'book',
    route: '/biodata-maker', description: 'Marriage and professional biodata with photo',
    keywords: ['biodata', 'marriage', 'matrimonial', 'rishta', 'profile'],
  },
  {
    id: 'nav-pricing', label: 'Pricing & Plans', group: 'Navigation', icon: 'zap',
    route: '/pricing', description: 'Compare the free and Pro plans',
    keywords: ['upgrade', 'pro', 'price', 'cost', 'plans', 'premium'],
  },
];

const DASHBOARD_CREATE: CommandItem[] = [
  {
    id: 'create-portfolio', label: 'Create a new portfolio', group: 'Create', icon: 'layout-grid',
    route: '/portfolio', description: 'Open the portfolio builder', pro: true,
    keywords: ['new portfolio', 'add portfolio', 'website', 'personal site'],
  },
  {
    id: 'create-conversion', label: 'Start a file conversion', group: 'Create', icon: 'refresh',
    route: '/tools', description: 'Pick a converter and upload a file',
    keywords: ['new conversion', 'convert', 'upload', 'transform'],
  },
  {
    id: 'create-cover-letter', label: 'Create a cover letter', group: 'Create', icon: 'send',
    route: '/resume-builder/cover-letter', description: 'Generate one from your resume', pro: true,
    keywords: ['new cover letter', 'write letter'],
  },
  {
    id: 'create-biodata', label: 'Create a biodata', group: 'Create', icon: 'book',
    route: '/biodata-maker', description: 'Marriage or professional biodata',
    keywords: ['new biodata', 'marriage biodata'],
  },
  {
    id: 'create-from-template', label: 'Open resume templates', group: 'Create', icon: 'grid',
    route: '/resume-templates', description: 'Start from one of 77 designs',
    keywords: ['browse templates', 'pick a template', 'designs'],
  },
];

const DASHBOARD_ACTIONS: CommandItem[] = [
  {
    id: 'action-billing', label: 'Open billing', group: 'Actions', icon: 'credit-card',
    route: '/dashboard/billing', description: 'Invoices and payment history',
    keywords: ['invoice', 'receipt', 'payment history', 'gst'],
  },
  {
    id: 'action-manage-subscription', label: 'Manage subscription', group: 'Actions', icon: 'shield-check',
    route: '/dashboard/billing', description: 'Change, renew or cancel your plan',
    keywords: ['cancel', 'renew', 'change plan', 'downgrade', 'subscription', 'refund'],
  },
  {
    id: 'action-upgrade', label: 'Upgrade to Pro', group: 'Actions', icon: 'zap',
    route: '/pricing', description: 'Unlock the job tracker, portfolios and AI tools',
    keywords: ['upgrade', 'buy', 'premium', 'subscribe', 'pro'],
  },
  {
    id: 'action-help', label: 'Contact support', group: 'Actions', icon: 'help-circle',
    route: '/contact', description: 'Get help from the team',
    keywords: ['help', 'support', 'bug', 'report', 'feedback', 'contact'],
  },
];

/**
 * Tool cards carry an emoji, which is the wrong weight next to the app's
 * stroked icons — the palette draws one icon per category instead so the
 * rows stay visually even.
 */
const TOOL_ICONS: Record<string, IconName> = {
  pdf: 'file-text',
  image: 'image',
  document: 'file-check',
  archive: 'archive',
  resume: 'briefcase',
  biodata: 'book',
};

/**
 * Every converter, searchable by name, accepted input and output format —
 * so "heic", "xlsx" or "epub" finds the right page without knowing its title.
 */
const TOOL_COMMANDS: CommandItem[] = TOOLS.map((t): CommandItem => ({
  id: `tool-${t.id}`,
  label: t.title,
  description: t.description,
  icon: TOOL_ICONS[t.category] ?? 'refresh',
  group: 'Tools',
  route: t.route,
  meta: t.outputFormat,
  keywords: [
    t.category,
    t.outputFormat.toLowerCase(),
    ...t.acceptedFormats.map((f) => f.replace(/^\./, '')),
  ],
}));

export const DASHBOARD_COMMANDS: CommandItem[] = [
  ...DASHBOARD_NAVIGATION,
  ...DASHBOARD_CREATE,
  ...TOOL_COMMANDS,
  ...DASHBOARD_ACTIONS,
];

// ── Admin panel ─────────────────────────────────────────────────────────────
//
// Permission keys mirror admin-nav.data.ts, which mirrors the server's
// RBAC map. An item with `permissions` is hidden outright unless the admin
// holds one of them — the palette must never offer a route the admin would
// be bounced out of, or an action the API would 403.

const ADMIN_NAVIGATION: CommandItem[] = [
  {
    id: 'admin-nav-dashboard', label: 'Admin Dashboard', group: 'Navigation', icon: 'grid',
    route: '/admin/dashboard', description: 'Platform totals, queue health and revenue',
    permissions: ['analytics.view'],
    keywords: ['overview', 'home', 'stats', 'summary'],
  },
  {
    id: 'admin-nav-users', label: 'Users', group: 'Navigation', icon: 'users',
    route: '/admin/users', description: 'Accounts, roles and subscriptions',
    permissions: ['users.view'],
    keywords: ['accounts', 'members', 'customers', 'people', 'roles'],
  },
  {
    id: 'admin-nav-portfolios', label: 'Portfolios', group: 'Navigation', icon: 'globe',
    route: '/admin/portfolios', description: 'Published sites and moderation',
    permissions: ['portfolios.view'],
    keywords: ['sites', 'published', 'moderation', 'featured'],
  },
  {
    id: 'admin-nav-conversions', label: 'File Conversions', group: 'Navigation', icon: 'file-text',
    route: '/admin/conversions', description: 'Conversion history and job queue',
    permissions: ['conversions.view'],
    keywords: ['jobs', 'queue', 'history', 'files', 'converters'],
  },
  {
    id: 'admin-nav-subscriptions', label: 'Subscriptions & Payments', group: 'Navigation', icon: 'credit-card',
    route: '/admin/subscriptions', description: 'Plans, payments and invoices',
    permissions: ['payments.view', 'users.subscription.manage'],
    keywords: ['billing', 'razorpay', 'invoice', 'refund', 'revenue', 'plans'],
  },
  {
    id: 'admin-nav-analytics', label: 'Analytics & Revenue', group: 'Navigation', icon: 'bar-chart-2',
    route: '/admin/analytics', description: 'Growth, tool usage and revenue trends',
    permissions: ['analytics.view'],
    keywords: ['charts', 'reports', 'growth', 'mrr', 'trends', 'usage'],
  },
  {
    id: 'admin-nav-activity', label: 'Activity Logs', group: 'Navigation', icon: 'activity',
    route: '/admin/activity', description: 'Audit trail of admin actions',
    permissions: ['activity.view'],
    keywords: ['audit', 'logs', 'history', 'trail', 'events'],
  },
  {
    id: 'admin-nav-settings', label: 'Settings', group: 'Navigation', icon: 'settings',
    route: '/admin/settings', description: 'Plans, branding and system logs',
    permissions: ['settings.plans.manage', 'settings.branding.manage', 'settings.logs.view'],
    keywords: ['configuration', 'plans', 'branding', 'system'],
  },
];

/**
 * Filtered views of the admin lists. Each one is a real deep link: the list
 * components read these query params on init, so landing from here shows the
 * filtered table, not an unfiltered one with a misleading title.
 */
const ADMIN_ACTIONS: CommandItem[] = [
  {
    id: 'admin-action-new-user', label: 'Create a user', group: 'Create', icon: 'plus',
    route: '/admin/users?new=1', description: 'Add an account manually',
    permissions: ['users.edit'],
    keywords: ['add user', 'new account', 'invite'],
  },
  {
    id: 'admin-action-pro-users', label: 'View paying users', group: 'Actions', icon: 'shield-check',
    route: '/admin/users?plan=monthly', description: 'Users on a monthly plan',
    permissions: ['users.view'],
    keywords: ['subscribers', 'pro users', 'premium', 'paid'],
  },
  {
    id: 'admin-action-admins', label: 'View admin accounts', group: 'Actions', icon: 'shield',
    route: '/admin/users?role=admin', description: 'Accounts with panel access',
    permissions: ['users.view'],
    keywords: ['staff', 'roles', 'permissions', 'superadmin', 'moderator'],
  },
  {
    id: 'admin-action-suspended', label: 'View suspended users', group: 'Actions', icon: 'lock',
    route: '/admin/users?status=suspended', description: 'Accounts currently blocked',
    permissions: ['users.view'],
    keywords: ['banned', 'blocked', 'disabled', 'moderation'],
  },
  {
    id: 'admin-action-failed-conversions', label: 'View failed conversions', group: 'Actions', icon: 'alert-circle',
    route: '/admin/conversions?status=failed', description: 'Jobs that errored out',
    permissions: ['conversions.view'],
    keywords: ['errors', 'failures', 'broken', 'retry', 'queue'],
  },
  {
    id: 'admin-action-processing-conversions', label: 'View in-flight conversions', group: 'Actions', icon: 'clock',
    route: '/admin/conversions?status=processing', description: 'Jobs currently running',
    permissions: ['conversions.view'],
    keywords: ['processing', 'running', 'in progress', 'active'],
  },
  {
    id: 'admin-action-queue', label: 'Open the live job queue', group: 'Actions', icon: 'activity',
    route: '/admin/conversions?tab=queue', description: 'Waiting, active and failed worker jobs',
    permissions: ['conversions.view'],
    keywords: ['queue', 'workers', 'redis', 'backlog', 'waiting'],
  },
  {
    id: 'admin-action-published-portfolios', label: 'View published portfolios', group: 'Actions', icon: 'globe',
    route: '/admin/portfolios?status=published', description: 'Live public sites',
    permissions: ['portfolios.view'],
    keywords: ['live', 'public', 'sites'],
  },
  {
    id: 'admin-action-featured-portfolios', label: 'View featured portfolios', group: 'Actions', icon: 'star',
    route: '/admin/portfolios?featured=true', description: 'Portfolios marked as featured',
    permissions: ['portfolios.view'],
    keywords: ['featured', 'showcase', 'highlighted'],
  },
  {
    id: 'admin-action-revenue', label: 'Open revenue report', group: 'Actions', icon: 'trending-up',
    route: '/admin/analytics', description: 'Revenue and subscription trends',
    permissions: ['analytics.view'],
    keywords: ['revenue', 'money', 'mrr', 'earnings', 'income'],
  },
  {
    id: 'admin-action-plans', label: 'Manage pricing plans', group: 'Actions', icon: 'tag',
    route: '/admin/settings', description: 'Edit plan names, prices and limits',
    permissions: ['settings.plans.manage'],
    keywords: ['pricing', 'plans', 'tiers', 'limits'],
  },
  {
    id: 'admin-action-exit', label: 'Back to my dashboard', group: 'Actions', icon: 'arrow-left',
    route: '/dashboard', description: 'Leave the admin panel',
    keywords: ['exit admin', 'customer', 'leave'],
  },
];

export const ADMIN_COMMANDS: CommandItem[] = [...ADMIN_NAVIGATION, ...ADMIN_ACTIONS];
