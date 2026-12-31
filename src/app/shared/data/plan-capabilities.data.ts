import { IconName } from './icon-paths.data';

/**
 * What each capability actually buys, in user-facing words.
 *
 * The ids mirror `CAP` in backend config/plans.js exactly. That file's rule is
 * that a capability may only exist if a gate enforces it, so this list cannot
 * advertise something the server does not withhold — and equally, nothing may
 * be listed as locked unless one of these ids gates it.
 *
 * `ALWAYS_FREE` matters as much as the locked list. Several things users
 * assume are paid are not, and a customer who upgrades to get a public
 * portfolio URL has paid for something they already had.
 */
export type CapabilityId =
  | 'resume.premiumTemplates'
  | 'portfolio.premiumTemplates'
  | 'coverLetter'
  | 'jobTracker'
  | 'proQuotas';

export interface CapabilityRow {
  id: CapabilityId;
  label: string;
  icon: IconName;
  /** What the account gets without this capability. Never "nothing" unless true. */
  withoutIt: string;
  /** What having it changes. */
  withIt: string;
  /** Where the gate lives, so a future audit can re-verify the claim. */
  enforcedIn: string;
  /** Route that uses the feature, for a direct link. */
  route?: string;
}

export const CAPABILITY_ROWS: CapabilityRow[] = [
  {
    id: 'resume.premiumTemplates',
    label: 'Premium resume templates',
    icon: 'file-text',
    withoutIt: '55 free templates, exported with no watermark',
    withIt: 'All 77 templates, including the 22 premium designs, watermark-free',
    enforcedIn: 'resume.controller.js',
    route: '/resume-templates',
  },
  {
    id: 'coverLetter',
    label: 'Cover Letter Builder',
    icon: 'send',
    withoutIt: 'Not available',
    withIt: 'AI-written cover letters, counted against your daily AI requests',
    enforcedIn: 'ai.routes.js (requiresPro)',
    route: '/resume-builder/cover-letter',
  },
  {
    id: 'jobTracker',
    label: 'Job Tracker',
    icon: 'briefcase',
    // Reads stay open on purpose, so a lapsed account can still export.
    withoutIt: 'You can still open and export entries you already saved',
    withIt: 'Add, edit and delete job applications and interview stages',
    enforcedIn: 'career.routes.js (requiresPro on writes)',
    route: '/dashboard/job-tracker',
  },
  {
    id: 'proQuotas',
    label: 'Higher AI and ATS limits',
    icon: 'sparkles',
    withoutIt: '3 AI requests and 2 ATS scans a day',
    withIt: '50 AI requests and 20 ATS scans a day',
    enforcedIn: 'ai.controller.js / atsChecker.controller.js',
  },
  {
    id: 'portfolio.premiumTemplates',
    label: 'Premium portfolio templates',
    icon: 'layout-grid',
    withoutIt: '2 free portfolio templates',
    withIt: 'All 5, including the 3 premium designs',
    enforcedIn: 'portfolio.controller.js saveDraft',
    route: '/portfolio/edit',
  },
];

/**
 * Never gated for anyone. Verified against the routes, not against marketing:
 * portfolio routes lost `requiresPro` entirely, and the two per-plan limits in
 * SUBSCRIPTION_PLANS (conversionsPerDay, maxFileSizeMb) are dead — nothing
 * reads them — so neither may be shown as a free-tier restriction.
 */
export const ALWAYS_FREE: { label: string; detail: string; icon: IconName }[] = [
  { label: 'All conversion tools', detail: 'Every converter, with no daily cap and no per-plan file-size limit', icon: 'refresh' },
  { label: 'Unlimited saved resumes', detail: 'No cap on how many you keep', icon: 'file-text' },
  { label: 'Unlimited PDF and Word downloads', detail: 'No plan limit; only a shared anti-abuse rate limit', icon: 'download' },
  { label: 'Portfolio builder and publishing', detail: 'Build, publish, your public URL, SEO and the visitor counter', icon: 'layout-grid' },
  { label: 'Portfolio contact form', detail: 'Enquiries arrive in your dashboard inbox', icon: 'mail' },
  { label: 'ATS resume checker', detail: 'Within the daily scan limit for your plan', icon: 'check-circle' },
  { label: 'Biodata maker', detail: 'Included for everyone', icon: 'user' },
];

/** Plan key -> what to call it. Mirrors backend config/plans.js labels. */
export const PLAN_LABELS: Record<string, string> = {
  free: 'Free',
  monthly: 'Pro Monthly',
  yearly: 'Pro Yearly',
  lifetime: 'Pro Lifetime',
  portfolio_yearly: 'Portfolio Only',
};

/**
 * Which paid plan unlocks a capability, for an accurate call to action.
 * Portfolio premium templates are the one thing sold on their own, so a user
 * who only wants those is not pushed at the full package.
 */
export function unlockedBy(id: CapabilityId): string {
  return id === 'portfolio.premiumTemplates'
    ? 'Pro, or Portfolio Only (₹149/yr)'
    : 'Pro';
}
