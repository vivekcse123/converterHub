import type { ToolCategory } from '../../core/models/tool.model';

/**
 * Icon-tile tint per tool category.
 *
 * Replaces the per-tool two-tone gradients (`Tool.color`) that gave the tools
 * grid ~20 competing colour pairs. Tinting by category instead keeps the useful
 * visual grouping — PDF vs image vs career tools — with a restrained palette,
 * and lets the glyph inherit colour via `currentColor`.
 */
export const TOOL_CATEGORY_TINT: Record<ToolCategory, string> = {
  pdf:      'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 ring-1 ring-primary-100 dark:ring-primary-900/60',
  document: 'bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 ring-1 ring-sky-100 dark:ring-sky-900/60',
  image:    'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 ring-1 ring-amber-100 dark:ring-amber-900/60',
  archive:  'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-1 ring-slate-200 dark:ring-slate-700',
  resume:   'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-100 dark:ring-emerald-900/60',
  biodata:  'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 ring-1 ring-rose-100 dark:ring-rose-900/60',
};

/** Fallback for surfaces whose items may not carry a known category. */
export const TOOL_TINT_FALLBACK = TOOL_CATEGORY_TINT.archive;
