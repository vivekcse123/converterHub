/**
 * Single source of truth for plan pricing and feature access.
 * Used by: pricing page, upgrade modal, dashboard, backend (mirrored in subscription.controller.js).
 */

// ─── Prices, 2026-12-27 ──────────────────────────────────────────────────
// Mirrors PLANS in backend controllers/subscription.controller.js (and the
// two subscription rows in webhook.controller.js). Paise values must match
// the backend exactly — the server, not this file, decides what is charged.
//
// SAVINGS FIELDS ARE BACK AS OF THE 2026-12-31 REPRICE, and this time they
// are arithmetically true. Yearly went ₹599 → ₹299 while Monthly stayed ₹49:
//
//   12 × ₹49 = ₹588   vs   ₹299 once   →   saves ₹289 (49%), ₹24.92/mo
//
// They had been deleted because at ₹599 the yearly plan was ₹11 DEARER than
// paying monthly, so every "save 41%" claim inherited from the old ₹99/₹699
// pair was false. The rule the previous note set — reintroduce them only once
// Yearly drops below ₹588 (= 12 × ₹49) — is now satisfied, so they return
// recomputed from the CURRENT pair rather than restored from history.
//
// If Monthly or Yearly moves again, recompute these three from the new pair
// or delete them. Never carry them across a reprice unchecked: that is the
// exact mistake that produced the false 41% in the first place.
//
// Lifetime was withdrawn from sale on 2026-12-27 and is not listed here, so
// `PaidPlan` no longer includes it and no card can be rendered for it.
// Existing lifetime customers are unaffected: entitlement lives in
// AuthService.currentPlan() / backend utils/entitlement.js, both of which
// still recognise 'lifetime' and still grant Pro permanently.
export const PLAN_PRICES = {
  monthly: {
    paise:        4900,
    display:      '₹49',
    period:       '/mo',
    tagline:      'Cancel anytime',
    billedAs:     'Billed every month',
  },
  yearly: {
    paise:        29900,
    display:      '₹299',
    period:       '/yr',
    tagline:      'Save ₹289 a year',
    billedAs:     'Billed once a year · No monthly renewals',
    // All three recomputed from the live ₹49 / ₹299 pair on 2026-12-31.
    regularPrice: '₹588',      // 12 × ₹49, what a year of Monthly costs
    savingsPct:   '49%',       // (588 - 299) / 588
    monthlyEquiv: '₹25/mo',    // 299 / 12 = ₹24.92, rounded for display
  },
} as const;

/**
 * Portfolio Only — ₹149 / 12 months (was ₹299 until the 2026-12-31
 * reprice), added 2026-12-30.
 *
 * Kept OUT of PLAN_PRICES on purpose. `PaidPlan` is derived from that object
 * and is used throughout the resume builder to mean "a Complete package
 * plan"; widening it here would make every `PaidPlan` call site silently
 * accept a plan that grants none of the resume features they gate on.
 *
 * Mirrors PLANS.portfolio_yearly in backend config/plans.js. The server
 * decides what is charged — this is display only.
 *
 * NOT RECURRING. It is a one-time 12-month order, so nothing here may say
 * "renews automatically"; `billedAs` states the real behaviour.
 */
export const PORTFOLIO_PLAN = {
  paise:    14900,
  display:  '₹149',
  period:   '/yr',
  tagline:  'Portfolio templates only',
  billedAs: 'One payment for 12 months · Does not auto-renew',
} as const;

/**
 * Purchasable plans only. Retired plans are deliberately absent from
 * PLAN_PRICES — `PaidPlan` is derived from it, so anything listed there is
 * purchasable as far as the type system is concerned, and a withdrawn plan
 * must be renderable without being sellable.
 *
 * The admin panel labels an existing lifetime subscription's rate as
 * "Paid once" rather than restating its original ₹1,499 list price, and shows
 * each customer's real charge from `amount` on their Payment record. That is
 * why no historical price constant is needed here: a reprice must never
 * restate what an existing customer actually agreed to pay.
 */
export type PaidPlan = keyof typeof PLAN_PRICES;
export type PlanType = 'free' | PaidPlan;

/** Feature rows shown in comparison table. freeVal / proVal = display string. freeOk / proOk = check color. */
export interface PlanFeatureRow {
  label:   string;
  freeVal: string;
  proVal:  string;
  freeOk:  boolean;
  proOk:   boolean;
  section?: string;
}

// ─── Verified against backend enforcement, 2026-12-27 (second audit) ──────
// Only claim a limit here if the server actually imposes it. Traced through
// routes -> middleware -> controller -> config/constants.js:
//
//   ENFORCED
//     premium templates  resume.controller.js blocks non-Pro (403) unless the
//                        template was purchased individually. 22 premium /
//                        55 free / 77 total; PREMIUM_TEMPLATE_IDS matches.
//     watermark          hasFullAccess = isPro || purchased || !isPremium, so
//                        free templates never carry one.
//     AI requests        SUBSCRIPTION_PLANS.aiRequestsPerDay — 3 free, 50 Pro,
//                        checked in ai.controller.js checkAiLimit().
//     ATS scans          SUBSCRIPTION_PLANS.atsScansPerDay — 2 free, 20 Pro,
//                        checked in atsChecker.controller.js.
//     portfolio          CORRECTED 2026-12-30. portfolio.routes.js is NOT
//                        behind requiresPro any more — it was removed from
//                        save, publish and upload, so building AND publishing
//                        a portfolio (public URL, SEO, contact form, visitor
//                        count) is FREE. The only portfolio thing the server
//                        withholds is the 3 premium templates, enforced
//                        per-template in portfolio.controller.js saveDraft
//                        via hasCapability(PORTFOLIO_PREMIUM_TEMPLATES).
//                        The Portfolio Only plan (₹149/yr) buys exactly that
//                        capability and nothing else.
//     cover letter       ai.routes.js /resume/cover-letter behind requiresPro
//                        (added 2026-12-27; was client-side gated only).
//
//   NOT A PLAN LIMIT — do not advertise as one
//     saved resumes      no cap anywhere in resume.controller.js.
//     PDF/DOCX downloads no per-plan cap. resume.routes.js applies a flat
//                        abuse guard of 10 requests / 10 min to free and Pro
//                        alike. That is a rate limit, not an entitlement.
//
//     Job Tracker        Pro for WRITES. job-tracker.component.ts renders an
//                        "Upgrade to Pro — Unlock Tracker" paywall, so the
//                        product has always treated it as Pro; the API just
//                        had no check, which is a UI-only gate. Fixed:
//                        career.routes.js now applies requiresPro to create/
//                        update/delete/timeline. GET /jobs and /stats stay
//                        open so an account that already holds entries can
//                        still read and export them after a downgrade.
//
//   DEFINED BUT DEAD — must NOT appear on the pricing page
//     conversionsPerDay  User.canConvert() exists but is never called.
//     maxFileSizeMb      only a Plan.js schema default; nothing reads it.
export const FEATURE_TABLE: Array<PlanFeatureRow & { section?: string }> = [
  { section: 'Resume Builder', label: '', freeVal: '', proVal: '', freeOk: false, proOk: false },
  { label: 'Templates',              freeVal: '55 free',        proVal: 'All 77',            freeOk: true,  proOk: true  },
  { label: 'Premium templates',      freeVal: '-',              proVal: '22 exclusive',      freeOk: false, proOk: true  },
  { label: 'Resumes saved',          freeVal: 'No limit',       proVal: 'No limit',          freeOk: true,  proOk: true  },
  { label: 'PDF / Word downloads',   freeVal: 'No plan limit',  proVal: 'No plan limit',     freeOk: true,  proOk: true  },
  { label: 'Watermark',              freeVal: 'Premium only',   proVal: 'Never',             freeOk: true,  proOk: true  },
  { section: 'AI & Analysis', label: '', freeVal: '', proVal: '', freeOk: false, proOk: false },
  { label: 'ATS scans',              freeVal: '2 per day',      proVal: '20 per day',        freeOk: true,  proOk: true  },
  { label: 'AI requests',            freeVal: '3 per day',      proVal: '50 per day',        freeOk: true,  proOk: true  },
  { label: 'AI writing assistant',   freeVal: 'Within 3/day',   proVal: 'Within 50/day',     freeOk: true,  proOk: true  },
  { section: 'Career Tools', label: '', freeVal: '', proVal: '', freeOk: false, proOk: false },
  { label: 'Cover Letter Builder',   freeVal: '-',              proVal: 'Within 50/day',     freeOk: false, proOk: true  },
  { label: 'Portfolio Builder',      freeVal: 'Included',       proVal: 'Included',          freeOk: true,  proOk: true  },
  { label: 'Portfolio public URL',   freeVal: 'Included',       proVal: 'Included',          freeOk: true,  proOk: true  },
  { label: 'Portfolio templates',    freeVal: '2 free',         proVal: 'All 5',             freeOk: true,  proOk: true  },
  { label: 'Biodata Maker',          freeVal: 'Included',       proVal: 'Included',          freeOk: true,  proOk: true  },
];

/** Short list used in upgrade modal and free plan column. */
export const FREE_PLAN_BULLETS = [
  { text: 'Resume Builder',                 ok: true  },
  { text: '55 free templates',              ok: true  },
  { text: 'Basic ATS score',                ok: true  },
  { text: 'No cap on saved resumes',        ok: true  },
  { text: 'PDF download, no watermark',      ok: true  },
  { text: 'Premium templates',              ok: false },
  { text: 'Premium designs without stamp',  ok: false },
  { text: 'Cover Letter Builder',           ok: false },
  { text: 'Portfolio Builder + public URL', ok: true  },
  { text: 'Premium portfolio templates',    ok: false },
  { text: 'Job Tracker',                    ok: false },
];

export const PRO_HIGHLIGHTS = [
  { svgPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z', label: 'All 77 resume templates'      },
  { svgPath: 'M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636',                          label: 'Premium templates, no stamp'         },
  { svgPath: 'M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15',            label: 'No cap on resumes or downloads'},
  { svgPath: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z', label: 'AI Writing Assistant' },
  { svgPath: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',                  label: 'Cover Letter Builder'         },
  { svgPath: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z', label: 'All 5 portfolio templates' },
  { svgPath: 'M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z',              label: 'All Future Pro Features'     },
];

export const PRO_FULL_LIST = [
  'All 77 templates (22 exclusive premium)',
  'Premium templates export with no watermark',
  'No cap on saved resumes or downloads',
  '20 ATS scans per day (free plan gets 2)',
  '50 AI requests per day (free plan gets 3)',
  'Cover Letter Builder (within the 50 AI requests/day)',
  'All 5 portfolio templates (3 premium) — also sold alone at ₹149/yr',
  'Job Application Tracker',
  'Early access to new templates',
  'Priority support',
];

// 'Exclusive yearly-only designs' was dropped with the savings copy: no
// template in resume-templates.data.ts is gated to the yearly plan, so it was
// a claim the product does not implement.
/**
 * Portfolio Only bullets.
 *
 * Every line is either something the plan genuinely unlocks, or something
 * labelled as already free. Nothing here is a capability the server does not
 * withhold — listing "create a portfolio" as a paid benefit would be charging
 * for what the free tier already has.
 */
export const PORTFOLIO_PLAN_BULLETS = [
  { text: 'All 5 portfolio templates, including the 3 premium designs', ok: true },
  { text: 'Executive Pro, Developer Studio & Freelancer Studio',        ok: true },
  { text: 'Switch between templates anytime, content is kept',          ok: true },
  { text: 'Everything in the free portfolio builder, included',         ok: true },
  { text: 'Resume premium templates',                                   ok: false },
  { text: 'Cover Letter Builder',                                       ok: false },
  { text: 'Job Tracker',                                                ok: false },
  { text: 'Pro AI & ATS daily limits',                                  ok: false },
];

/** Free portfolio features — true for everyone, listed so the ₹149 card can
 *  be honest about what is NOT exclusive to it. */
export const PORTFOLIO_FREE_BULLETS = [
  'Build and publish a portfolio',
  'Your own apnaconverter.com/p/ URL',
  '2 free templates',
  'SEO settings & social preview',
  'Working contact form',
  'Visitor count',
];

export const YEARLY_EXTRA = [
  'Everything in Monthly',
  // Leads on price because, since the 2026-12-31 reprice, it is the strongest
  // TRUE claim. At ₹599 the list could only sell billing frequency.
  '₹289 cheaper than 12 months of Monthly (₹588)',
  'Works out at about ₹25 a month',
  'One payment a year instead of twelve',
  'Early access to every new template',
  'Priority email support',
  'All future Pro features - always',
];
