import { Injectable, Signal, computed, inject, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import {
  ADMIN_COMMANDS, COMMAND_GROUP_ORDER, CommandGroup, CommandItem, DASHBOARD_COMMANDS,
} from '../../shared/data/command-registry.data';
import { AuthService } from './auth.service';
import { ThemeService } from './theme.service';
import { AdminPermissionService } from './admin-permission.service';

export { COMMAND_GROUP_ORDER } from '../../shared/data/command-registry.data';
export type { CommandGroup, CommandItem } from '../../shared/data/command-registry.data';

/** A command plus everything the view needs to draw it: where it matched, how well. */
export interface CommandHit {
  item: CommandItem;
  score: number;
  /** Character ranges to <mark> in the label / description. */
  labelRanges: ReadonlyArray<readonly [number, number]>;
  descRanges: ReadonlyArray<readonly [number, number]>;
}

export interface CommandSection {
  name: CommandGroup;
  hits: CommandHit[];
}

const PINS_KEY = 'ch_cmdk_pins';
const HISTORY_KEY = 'ch_cmdk_history';
const MAX_HISTORY = 12;
const MAX_RECENT_SHOWN = 5;
/** Tools alone are 38 entries — unbounded, they bury every other group. */
const PRE_QUERY_CAPS: Partial<Record<CommandGroup, number>> = { Tools: 6, Recent: MAX_RECENT_SHOWN };
const QUERY_CAP = 8;

/**
 * Cmd/Ctrl+K command palette — one service, one component, both shells.
 *
 * Scope (admin vs. customer) is read from the URL and decides which
 * registry array is in play; within the admin scope every item is further
 * filtered by `AdminPermissionService`, so a support-role admin is never
 * offered a route `adminGuard` + the module's own permission checks would
 * bounce them out of. Nothing here fabricates data: "Recent" is the
 * router's own navigation history plus whatever real entities a feature
 * registers via `registerSource()`.
 *
 * Why features push commands in rather than the service pulling them:
 * resumes, portfolios and conversion history live in lazily-loaded feature
 * chunks. Importing those stores here would drag them (and their models)
 * into the initial bundle and instantiate them inside the admin panel,
 * which has no use for any of it.
 */
@Injectable({ providedIn: 'root' })
export class CommandPaletteService {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly perms = inject(AdminPermissionService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly isOpen = signal(false);
  readonly query = signal('');

  private readonly currentUrl = signal(this.router.url);
  readonly scope = computed<'admin' | 'dashboard'>(() =>
    this.currentUrl().startsWith('/admin') ? 'admin' : 'dashboard');

  private readonly sources = signal<ReadonlyArray<Signal<CommandItem[]>>>([]);
  private readonly pinnedIds = signal<string[]>(this.loadIds(PINS_KEY));
  private readonly history = signal<string[]>(this.loadIds(HISTORY_KEY));

  constructor() {
    this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd))
      .subscribe((e) => {
        this.currentUrl.set(e.urlAfterRedirects);
        this.recordVisit(e.urlAfterRedirects);
      });
  }

  // ── Feature-contributed commands ──────────────────────────────────────────

  /**
   * Lets a lazily-loaded feature add real, data-backed rows (a specific
   * resume, a specific conversion) for as long as it is mounted. Returns an
   * unregister function the caller must run on destroy.
   */
  registerSource(source: Signal<CommandItem[]>): () => void {
    this.sources.update((list) => [...list, source]);
    return () => this.sources.update((list) => list.filter((s) => s !== source));
  }

  // ── The pool ──────────────────────────────────────────────────────────────

  /** Actions that need core services, so they live here rather than in the static data. */
  private readonly builtInActions = computed<CommandItem[]>(() => {
    if (this.scope() === 'admin') return [];
    const dark = this.theme.isDark();
    return [
      {
        id: 'action-theme', group: 'Actions', icon: dark ? 'sun' : 'moon',
        label: dark ? 'Switch to light theme' : 'Switch to dark theme',
        description: 'Change the appearance of the whole app',
        keywords: ['theme', 'dark mode', 'light mode', 'appearance', 'contrast'],
        run: () => this.theme.toggle(),
      },
      {
        id: 'action-signout', group: 'Actions', icon: 'logout', label: 'Sign out',
        description: 'End this session',
        keywords: ['log out', 'logout', 'exit', 'leave'],
        run: () => this.auth.logout(),
      },
    ];
  });

  /** Everything reachable right now, already filtered by role and permission. */
  private readonly pool = computed<CommandItem[]>(() => {
    const base = this.scope() === 'admin' ? ADMIN_COMMANDS : DASHBOARD_COMMANDS;
    const extra = this.sources().flatMap((s) => s());
    return [...base, ...extra, ...this.builtInActions()].filter((c) => this.isPermitted(c));
  });

  private readonly poolById = computed(() => new Map(this.pool().map((c) => [c.id, c])));

  private isPermitted(c: CommandItem): boolean {
    if (!c.permissions?.length) return true;
    return this.perms.canAny(...c.permissions);
  }

  /** Pro-gated and the user is not Pro: still offered, but labelled honestly. */
  needsUpgrade(item: CommandItem): boolean {
    return !!item.pro && !this.auth.isPro();
  }

  // ── Pins ──────────────────────────────────────────────────────────────────

  /**
   * Ids are stripped of the `recent-` prefix first: a row lifted into the
   * Recent group is the same command as the one in its home group, and a
   * pin stored under the prefixed id would resolve against nothing on the
   * next open.
   */
  isPinned(id: string): boolean {
    return this.pinnedIds().includes(stripRecent(id));
  }

  /** Dynamic rows opt out — their ids don't survive the data changing underneath. */
  isPinnable(item: CommandItem): boolean {
    return item.pinnable !== false && !!item.route;
  }

  togglePin(id: string): void {
    const key = stripRecent(id);
    this.pinnedIds.update((ids) => ids.includes(key) ? ids.filter((x) => x !== key) : [...ids, key]);
    this.persist(PINS_KEY, this.pinnedIds());
  }

  // ── Navigation history ────────────────────────────────────────────────────

  /**
   * Real router history, so "Recent" reflects where the user actually went —
   * including from the sidebar, not only from this palette. Only URLs that
   * correspond to a known command are ever shown, so a one-off deep link
   * never turns into a nameless row.
   */
  private recordVisit(url: string): void {
    const key = normaliseUrl(url);
    this.history.update((list) => [key, ...list.filter((u) => u !== key)].slice(0, MAX_HISTORY));
    this.persist(HISTORY_KEY, this.history());
  }

  private readonly routeIndex = computed(() => {
    const index = new Map<string, CommandItem>();
    for (const c of this.pool()) {
      if (!c.route) continue;
      const key = normaliseUrl(c.route);
      if (!index.has(key)) index.set(key, c);   // first wins: Navigation outranks Actions
    }
    return index;
  });

  private readonly recentDestinations = computed<CommandItem[]>(() => {
    const index = this.routeIndex();
    const here = normaliseUrl(this.currentUrl());
    return this.history()
      .filter((u) => u !== here)
      .map((u) => index.get(u))
      .filter((c): c is CommandItem => !!c)
      .slice(0, MAX_RECENT_SHOWN)
      .map((c) => ({ ...c, id: `recent-${c.id}`, group: 'Recent' as const }));
  });

  // ── Results ───────────────────────────────────────────────────────────────

  readonly sections = computed<CommandSection[]>(() => {
    const q = this.query().trim().toLowerCase();
    return q ? this.searchSections(q) : this.restingSections();
  });

  /** Flat, in render order — what Arrow Up/Down walks. */
  readonly flatHits = computed<CommandHit[]>(() => this.sections().flatMap((s) => s.hits));

  readonly resultCount = computed(() => this.flatHits().length);

  /**
   * Nothing typed yet. Pinned and recently-visited rows are lifted to the
   * top AND removed from their home group — the same destination listed
   * twice reads as a bug, and halves how much the list can show.
   */
  private restingSections(): CommandSection[] {
    const pool = this.pool();
    const byId = this.poolById();

    const pinned = this.pinnedIds()
      .map((id) => byId.get(id))
      .filter((c): c is CommandItem => !!c)
      .map((c) => ({ ...c, group: 'Pinned' as const }));

    const recent = this.recentDestinations().filter((c) => !this.isPinned(c.id));
    const lifted = new Set([
      ...pinned.map((c) => c.id),
      ...recent.map((c) => stripRecent(c.id)),
    ]);

    const grouped = new Map<CommandGroup, CommandHit[]>();
    for (const item of [...pinned, ...recent, ...pool]) {
      if (item.group !== 'Pinned' && item.group !== 'Recent' && lifted.has(item.id)) continue;
      const bucket = grouped.get(item.group) ?? [];
      bucket.push({ item, score: 0, labelRanges: [], descRanges: [] });
      grouped.set(item.group, bucket);
    }

    return COMMAND_GROUP_ORDER
      .map((name) => ({ name, hits: (grouped.get(name) ?? []).slice(0, PRE_QUERY_CAPS[name] ?? Infinity) }))
      .filter((s) => s.hits.length > 0);
  }

  /**
   * A query is on. Recent *destinations* drop out (they are a shortcut for
   * the empty state, and they would duplicate their home group), but recent
   * *entities* contributed by a feature — a resume by its name, a converted
   * file by its filename — stay searchable, which is the whole point of
   * having them.
   */
  private searchSections(q: string): CommandSection[] {
    const grouped = new Map<CommandGroup, CommandHit[]>();

    for (const item of this.pool()) {
      const hit = scoreItem(item, q);
      if (!hit) continue;
      if (this.isPinned(item.id)) hit.score += 60;
      const bucket = grouped.get(item.group) ?? [];
      bucket.push(hit);
      grouped.set(item.group, bucket);
    }

    const sections = Array.from(grouped, ([name, hits]) => ({
      name,
      hits: hits.sort((a, b) => b.score - a.score).slice(0, QUERY_CAP),
    }));

    // Groups are ordered by their strongest match, so typing "users" puts
    // Navigation first and typing "failed" puts Actions first — but the
    // canonical order still breaks ties, so the list never jitters.
    return sections.sort((a, b) => {
      const diff = (b.hits[0]?.score ?? 0) - (a.hits[0]?.score ?? 0);
      return diff !== 0 ? diff : COMMAND_GROUP_ORDER.indexOf(a.name) - COMMAND_GROUP_ORDER.indexOf(b.name);
    });
  }

  // ── Open / close / run ────────────────────────────────────────────────────

  open(): void {
    this.query.set('');
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  toggle(): void {
    this.isOpen() ? this.close() : this.open();
  }

  setQuery(q: string): void {
    this.query.set(q);
  }

  /**
   * Closes first, then acts: a `run` that opens a dialog or a navigation
   * that lands on a focus-stealing page should not race the palette's own
   * teardown.
   */
  execute(item: CommandItem): void {
    this.close();
    if (item.run) { item.run(); return; }
    if (item.route) void this.router.navigateByUrl(item.route);
  }

  // ── Storage ───────────────────────────────────────────────────────────────

  private loadIds(key: string): string[] {
    if (!this.isBrowser) return [];
    try {
      const raw = localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];   // private mode / corrupt value — pins and history just don't persist
    }
  }

  private persist(key: string, ids: string[]): void {
    if (!this.isBrowser) return;
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* quota or private mode */ }
  }
}

// ── Matching ────────────────────────────────────────────────────────────────

function stripRecent(id: string): string {
  return id.startsWith('recent-') ? id.slice('recent-'.length) : id;
}

/** Trailing slash and the fragment are noise when comparing a route to a URL. */
function normaliseUrl(url: string): string {
  const [path] = url.split('#');
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

type Ranges = Array<readonly [number, number]>;

/**
 * Substring first, subsequence second. A contiguous hit is both a better
 * match and a better highlight than five scattered letters, so it has to
 * outrank one however short the query is.
 *
 * `fuzzy` is off for descriptions, and on a subsequence hit the matched
 * characters must sit close together. Both guards exist because a loose
 * subsequence over a sentence matches almost anything: without them
 * "refund" ranked "PDF to JSON" first (its description happens to contain
 * those six letters in order, 40 characters apart) and "sett" returned 18
 * of the 34 commands.
 */
function matchText(text: string, q: string, fuzzy = true): { score: number; ranges: Ranges } | null {
  const lower = text.toLowerCase();
  const at = lower.indexOf(q);

  if (at === 0) return { score: 1000 - text.length, ranges: [[0, q.length]] };
  if (at > 0) {
    const onWordBoundary = /[\s\-/&(,.]/.test(lower[at - 1]);
    return { score: (onWordBoundary ? 820 : 560) - text.length, ranges: [[at, at + q.length]] };
  }
  if (!fuzzy) return null;

  const ranges = subsequenceRanges(lower, q);
  if (!ranges) return null;
  const span = ranges[ranges.length - 1][1] - ranges[0][0];
  if (span > q.length * 3 + 2) return null;
  return { score: 300 - text.length - span, ranges };
}

/** Positions of a left-greedy subsequence match, merged into contiguous runs. */
function subsequenceRanges(text: string, q: string): Ranges | null {
  const ranges: Ranges = [];
  let qi = 0;
  let runStart = -1;

  for (let i = 0; i < text.length && qi < q.length; i++) {
    if (text[i] !== q[qi]) {
      if (runStart !== -1) { ranges.push([runStart, i]); runStart = -1; }
      continue;
    }
    if (runStart === -1) runStart = i;
    qi++;
    if (qi === q.length) { ranges.push([runStart, i + 1]); break; }
  }
  return qi === q.length ? ranges : null;
}

/**
 * Label beats keyword beats description, by a margin wide enough that a
 * weak hit in a strong field can never outrank a strong hit in a weak one.
 */
function scoreItem(item: CommandItem, q: string): CommandHit | null {
  const label = matchText(item.label, q);
  const desc = item.description ? matchText(item.description, q, false) : null;

  let score = label ? label.score : -Infinity;
  for (const kw of item.keywords ?? []) {
    const m = matchText(kw, q);
    if (m) score = Math.max(score, m.score - 260);
  }
  if (desc) score = Math.max(score, desc.score - 520);   // substring only — see matchText
  if (item.meta && item.meta.toLowerCase() === q) score = Math.max(score, 700);

  if (score === -Infinity) return null;
  return { item, score, labelRanges: label?.ranges ?? [], descRanges: desc?.ranges ?? [] };
}
