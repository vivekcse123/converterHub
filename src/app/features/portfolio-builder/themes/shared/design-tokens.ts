import { PortfolioTheme } from '../../models/portfolio.model';

/**
 * One resolver that turns a `PortfolioTheme` into CSS custom properties.
 *
 * Every template reads the same token names, so a change in the appearance
 * panel (palette, radius, spacing, type scale, button style…) affects all five
 * identically — the templates differ in *layout and typographic personality*,
 * not in how they interpret colour. Without this, "customisation" would have
 * to be reimplemented five times and would silently no-op on some templates,
 * which is exactly the failure mode the previous version had with its
 * `modeSupport: 'light-only'` escape hatch.
 *
 * Applied via `ThemeTokensDirective`, which calls `style.setProperty` directly.
 * Angular's `[style.--x]` binding and `[attr.style]` are both unreliable for
 * custom properties (the latter is sanitized away), so the directive writes
 * them imperatively.
 */

// ─── Colour utilities ───────────────────────────────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '').trim();
  const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h;
  const n = parseInt(full.slice(0, 6), 16);
  if (Number.isNaN(n)) return [37, 99, 235];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** WCAG relative luminance — used to pick readable text on top of the accent. */
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Text colour that stays legible on an arbitrary user-chosen accent. */
export function onAccent(hex: string): string {
  return luminance(hex) > 0.5 ? '#0b1020' : '#ffffff';
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mix(hex: string, towards: string, amount: number): string {
  const a = hexToRgb(hex), b = hexToRgb(towards);
  const out = a.map((v, i) => Math.round(v + (b[i] - v) * amount));
  return `#${out.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

// ─── Curated palettes ───────────────────────────────────────────────────────

export interface PalettePreset {
  id: string;
  name: string;
  accent: string;
  secondary: string;
  mode: 'light' | 'dark';
  /** Optional page background override for this palette's own mode; blank
   *  means "template default". Applied to the slot matching `mode`. */
  background?: string;
}

/** Deliberately a short, opinionated list. The brief asked for curated presets
 *  rather than hundreds of confusing settings. */
export const PALETTE_PRESETS: PalettePreset[] = [
  { id: 'ink',      name: 'Ink',          accent: '#2563eb', secondary: '#0ea5e9', mode: 'light' },
  { id: 'graphite', name: 'Graphite',     accent: '#111827', secondary: '#6b7280', mode: 'light' },
  { id: 'forest',   name: 'Forest',       accent: '#15803d', secondary: '#65a30d', mode: 'light' },
  { id: 'ember',    name: 'Ember',        accent: '#ea580c', secondary: '#f59e0b', mode: 'light' },
  { id: 'plum',     name: 'Plum',         accent: '#7c3aed', secondary: '#db2777', mode: 'light' },
  { id: 'navy',     name: 'Midnight Navy', accent: '#60a5fa', secondary: '#38bdf8', mode: 'dark', background: '#0b1220' },
  { id: 'carbon',   name: 'Carbon',       accent: '#22d3ee', secondary: '#34d399', mode: 'dark', background: '#0a0a0b' },
  { id: 'aubergine', name: 'Aubergine',   accent: '#c084fc', secondary: '#f472b6', mode: 'dark', background: '#140d1c' },
];

export function getPalette(id: string): PalettePreset | undefined {
  return PALETTE_PRESETS.find(p => p.id === id);
}

// ─── Typography ─────────────────────────────────────────────────────────────

export const FONT_STACKS: Record<string, string> = {
  inter: "'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
  poppins: "'Poppins', 'Inter', ui-sans-serif, system-ui, sans-serif",
  georgia: "Georgia, 'Iowan Old Style', 'Times New Roman', serif",
  'jetbrains-mono': "'JetBrains Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace",
};

export const FONT_LABELS: Record<string, string> = {
  inter: 'Inter — modern sans',
  poppins: 'Poppins — geometric sans',
  georgia: 'Georgia — classic serif',
  'jetbrains-mono': 'JetBrains Mono — technical',
};

/** `clamp()` ramps so headings shrink properly on a 390px phone without a
 *  single media query inside the templates. */
const TYPE_SCALE = {
  compact: { h1: 'clamp(1.85rem, 1.2rem + 2.6vw, 3rem)',   h2: 'clamp(1.3rem, 1.05rem + 1.1vw, 1.75rem)', h3: '1.05rem', body: '0.95rem', lead: '1.02rem' },
  default: { h1: 'clamp(2.15rem, 1.3rem + 3.6vw, 3.75rem)', h2: 'clamp(1.5rem, 1.15rem + 1.5vw, 2.15rem)',  h3: '1.15rem', body: '1rem',    lead: '1.12rem' },
  large:   { h1: 'clamp(2.5rem, 1.4rem + 4.6vw, 4.5rem)',   h2: 'clamp(1.7rem, 1.2rem + 2.2vw, 2.6rem)',    h3: '1.3rem',  body: '1.08rem', lead: '1.25rem' },
} as const;

const SECTION_SPACING = {
  compact: { y: 'clamp(2.5rem, 4vw, 3.5rem)', gap: '1.5rem' },
  default: { y: 'clamp(3.5rem, 6vw, 6rem)',   gap: '2rem' },
  roomy:   { y: 'clamp(4.5rem, 8vw, 8.5rem)', gap: '2.75rem' },
} as const;

const RADIUS = {
  sharp:   { sm: '0px',    md: '0px',    lg: '0px',    pill: '4px' },
  rounded: { sm: '6px',    md: '12px',   lg: '20px',   pill: '999px' },
  pill:    { sm: '10px',   md: '18px',   lg: '28px',   pill: '999px' },
} as const;

const WIDTH = { narrow: '880px', wide: '1140px' } as const;

// ─── Token resolution ───────────────────────────────────────────────────────

export type TokenMap = Record<string, string>;

/**
 * The page background for a theme's *current appearance mode*.
 *
 * Backgrounds are stored per mode (`backgroundLight` / `backgroundDark`)
 * rather than as one colour. A single `backgroundColor` was mode-independent,
 * so flipping Developer Studio (which ships a near-black background) to Light
 * left the page black while every foreground was recomputed toward black —
 * black text on a black page. The appearance toggle now genuinely swaps the
 * background instead of leaving a contradictory one behind.
 */
export function resolveBackground(theme: PortfolioTheme): string {
  const dark = theme.mode === 'dark';
  const custom = dark ? theme.backgroundDark : theme.backgroundLight;
  return (custom && custom.trim()) || (dark ? '#0b1220' : '#ffffff');
}

/**
 * Whether a colour is dark enough that foreground content must be light.
 *
 * The 0.4 threshold sits above mid-grey on the luminance curve, which is where
 * white text starts to beat black text for contrast.
 */
export function isDarkSurface(hex: string): boolean {
  return luminance(hex) < 0.4;
}


/** WCAG contrast ratio between two hex colours. */
function contrast(a: string, b: string): number {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * The accent, nudged until it is readable as text on `bg`.
 *
 * An accent is chosen for brand, not legibility, and the same mid-blue that
 * reads well on white is only ~3.6:1 on a dark page — below WCAG 1.4.3 for
 * body text. Rather than forbidding dark accents or silently rendering
 * low-contrast labels, the accent is walked toward white (on a dark surface)
 * or black (on a light one) in small steps until it clears the threshold.
 *
 * The hue is preserved because each step is a mix with pure white/black, so
 * the result still reads as the customer's colour — just light or dark enough
 * to be read. Solid fills keep the unmodified accent via `--pf-accent-fill`,
 * since a fill only needs 3:1 and should stay exactly what was picked.
 */
function legibleOn(accent: string, bg: string, target = 4.5): string {
  if (contrast(accent, bg) >= target) return accent;
  const towards = isDarkSurface(bg) ? '#ffffff' : '#000000';
  let best = accent;
  for (let step = 1; step <= 20; step++) {
    best = mix(accent, towards, step / 20);
    if (contrast(best, bg) >= target) return best;
  }
  return best;
}


/** Whichever of black or white reads better on `hex`. */
function bestOn(hex: string): string {
  return contrast('#ffffff', hex) >= contrast('#0b1020', hex) ? '#ffffff' : '#0b1020';
}

export function resolveTokens(theme: PortfolioTheme): TokenMap {
  const accent = theme.accentColor || '#2563eb';
  const secondary = theme.secondaryColor || accent;

  const bg = resolveBackground(theme);

  // Foregrounds are derived from the BACKGROUND'S MEASURED LUMINANCE, never
  // from `theme.mode`. Those two can disagree — a custom colour, a legacy
  // document, a half-applied palette — and whenever they did, the mode flag
  // won and the page became unreadable. Measuring the surface we are actually
  // painting on makes that failure structurally impossible: the text polarity
  // is always correct for the pixel behind it.
  const onDark = isDarkSurface(bg);

  // Surfaces derive from the page background so a custom background still
  // produces coherent cards and borders instead of floating grey boxes.
  const surface = mix(bg, onDark ? '#ffffff' : '#0b1020', onDark ? 0.06 : 0.035);
  const surface2 = mix(bg, onDark ? '#ffffff' : '#0b1020', onDark ? 0.11 : 0.07);
  const text = mix(bg, onDark ? '#ffffff' : '#000000', onDark ? 0.92 : 0.86);
  const heading = onDark ? '#ffffff' : mix(bg, '#000000', 0.94);
  // 0.58 both ways is not symmetry for its own sake: it is the point where
  // muted text clears 4.5:1 against the page background in BOTH polarities
  // (~5.3:1 on light, ~6.8:1 on dark). The app-wide `text-slate-400` muted
  // tone this replaces measured 2.56:1 on white, i.e. it failed WCAG 1.4.3.
  const muted = mix(bg, onDark ? '#ffffff' : '#000000', 0.58);
  const border = onDark ? rgba('#ffffff', 0.12) : rgba('#0b1020', 0.1);

  // `--pf-accent` is the value templates use for text, icons and rules, so it
  // must be readable. The raw pick survives as `--pf-accent-fill` for solid
  // fills, which only need 3:1 and should stay exactly the chosen colour.
  //
  // Measured against `surface2`, not the page background: accent-coloured text
  // frequently sits on a tinted card or chip rather than the page itself, and
  // that tint is the worst case in BOTH polarities — lighter than the page on
  // a dark theme, darker than it on a light one. Solving for the page alone
  // left chips at 4.1:1.
  const accentText = legibleOn(accent, surface2);

  const scale = TYPE_SCALE[theme.typeScale] ?? TYPE_SCALE.default;
  const spacing = SECTION_SPACING[theme.sectionSpacing] ?? SECTION_SPACING.default;
  const radius = RADIUS[theme.radius] ?? RADIUS.rounded;

  return {
    '--pf-accent': accentText,
    '--pf-accent-fill': accent,
    // Text placed ON an accent fill. Computed against `accentText` because
    // that is what `--pf-accent` actually holds — deriving it from the raw
    // accent put white on a lightened fill at 3.98:1.
    '--pf-accent-on': bestOn(accentText),
    '--pf-accent-soft': rgba(accent, onDark ? 0.18 : 0.1),
    '--pf-accent-line': rgba(accent, onDark ? 0.4 : 0.28),
    '--pf-secondary': secondary,

    // Error text has to stay readable on whatever surface it lands on.
    // A fixed #dc2626 measures about 3:1 against a near-black page, and it is
    // the one message a user must never fail to read.
    '--pf-danger': onDark ? '#f87171' : '#dc2626',
    '--pf-danger-soft': rgba(onDark ? '#f87171' : '#dc2626', onDark ? 0.18 : 0.1),

    '--pf-bg': bg,
    '--pf-surface': surface,
    '--pf-surface-2': surface2,
    '--pf-text': text,
    '--pf-heading': heading,
    '--pf-muted': muted,
    '--pf-border': border,
    '--pf-shadow': onDark
      ? '0 18px 40px -22px rgba(0,0,0,0.9)'
      : '0 18px 40px -24px rgba(11,16,32,0.28)',

    '--pf-radius-sm': radius.sm,
    '--pf-radius': radius.md,
    '--pf-radius-lg': radius.lg,
    '--pf-radius-pill': radius.pill,

    '--pf-section-y': spacing.y,
    '--pf-gap': spacing.gap,
    '--pf-max-w': WIDTH[theme.layoutWidth] ?? WIDTH.wide,

    '--pf-font-body': FONT_STACKS[theme.fontFamily] ?? FONT_STACKS['inter'],
    '--pf-font-head': FONT_STACKS[theme.headingFont || theme.fontFamily] ?? FONT_STACKS['inter'],
    '--pf-h1': scale.h1,
    '--pf-h2': scale.h2,
    '--pf-h3': scale.h3,
    '--pf-body': scale.body,
    '--pf-lead': scale.lead,

    // Button styling resolves to concrete values here rather than three class
    // permutations repeated in every template.
    '--pf-btn-bg': theme.buttonStyle === 'solid' ? accent
      : theme.buttonStyle === 'soft' ? rgba(accent, onDark ? 0.2 : 0.12) : 'transparent',
    '--pf-btn-fg': theme.buttonStyle === 'solid' ? onAccent(accent) : accent,
    '--pf-btn-border': theme.buttonStyle === 'outline' ? accent : 'transparent',
  };
}

/** Per-block `style.background` → a concrete background value. */
export function blockBackground(kind: string | undefined): string | null {
  switch (kind) {
    case 'surface': return 'var(--pf-surface)';
    case 'accent-tint': return 'var(--pf-accent-soft)';
    case 'contrast': return 'var(--pf-surface-2)';
    default: return null;
  }
}

/** Per-block `style.padding` → a vertical padding value. */
export function blockPadding(kind: string | undefined): string {
  switch (kind) {
    case 'compact': return 'calc(var(--pf-section-y) * 0.55)';
    case 'spacious': return 'calc(var(--pf-section-y) * 1.45)';
    default: return 'var(--pf-section-y)';
  }
}
