import { Injectable, inject, signal, computed } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  PortfolioBlockStyle,
  PortfolioData,
  PortfolioSection,
  PortfolioSectionType,
  PortfolioTheme,
  createBlankPortfolio,
  createDefaultSection,
  mapServerPortfolio,
  sectionMeta,
  uid,
} from '../models/portfolio.model';
import { canUseTemplate, getTemplateMeta } from '../data/portfolio-templates.data';
import { CAPABILITY } from '../../../core/services/auth.service';
import { CACHE_TTL } from '../../../core/services/cache-policy';

const AUTOSAVE_DEBOUNCE_MS = 1000;
const MAX_HISTORY = 40;

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
export type UsernameStatus = 'idle' | 'checking' | 'available' | 'taken' | 'invalid';

function clone<T>(value: T): T {
  return typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}


/**
 * Turns a save failure into something a customer can act on.
 *
 * Mongoose validation errors were being surfaced verbatim, so a server running
 * an older build answered a perfectly valid portfolio with
 * "`achievements` is not a valid enum value for path `type`." — which tells
 * the customer nothing and looks like data corruption. The section-type enum
 * is the tell-tale: the only way to hit it is a frontend that knows about
 * section types the deployed API does not, i.e. a version skew between the two
 * deployments, not anything wrong with the portfolio.
 */
function describeSaveError(err: any): string {
  const raw = String(err?.error?.message ?? err?.message ?? '');

  if (/is not a valid enum value for path `type`/.test(raw)) {
    const types = Array.from(raw.matchAll(/`([a-z]+)` is not a valid enum value/g)).map(m => m[1]);
    const list = types.length ? types.join(', ') : 'some sections';
    return `The server is running an older version that doesn't know about these section types yet: ${list}. `
      + `Your work is safe and still in the editor. It just can't be saved until the API is updated. `
      + `Remove those sections to save now, or try again once the backend is deployed.`;
  }
  if (err?.status === 403) return 'That change needs a Pro subscription.';
  if (err?.status === 409) return 'That portfolio URL is already taken. Pick another in Settings.';
  if (err?.status === 401) return 'Your session expired. Sign in again. Your changes are still in the editor.';
  if (err?.status === 0 || err?.status === undefined) {
    return 'Could not reach the server. Your changes are still here; they will save when the connection returns.';
  }
  return raw || 'Could not save your changes.';
}

@Injectable({ providedIn: 'root' })
export class PortfolioStoreService {
  private api  = inject(ApiService);
  private auth = inject(AuthService);

  readonly portfolio      = signal<PortfolioData | null>(null);
  readonly loading        = signal(false);
  readonly saveState      = signal<SaveState>('idle');
  readonly usernameStatus = signal<UsernameStatus>('idle');
  readonly lastError      = signal<string>('');

  /** True once the draft has diverged from the published snapshot in this
   *  session. Combined with the server's own flag so the badge is right both
   *  on a fresh load and immediately after an edit. */
  private readonly dirtySincePublish = signal(false);

  readonly selectedSectionId = signal<string | null>(null);
  readonly selectedSection = computed(() => {
    const id = this.selectedSectionId();
    return id ? this.portfolio()?.sections.find(s => s.id === id) ?? null : null;
  });

  /**
   * May the user apply the 3 PREMIUM templates?
   *
   * Was `isPro`, which became wrong when the Portfolio Only plan landed (₹149/yr):
   * those customers have isPro === false yet have paid for exactly these
   * templates, so an isPro check locked the only thing they bought. Named for
   * the question it answers so it cannot be reused as a general Pro check.
   * Mirrors hasCapability(user, CAP.PORTFOLIO_PREMIUM_TEMPLATES) on the
   * server, which is the enforcing side.
   */
  readonly canUsePremiumTemplates = computed(() =>
    this.auth.hasCapability(CAPABILITY.PORTFOLIO_PREMIUM_TEMPLATES));

  readonly template = computed(() => getTemplateMeta(this.portfolio()?.theme.templateId));

  /** The current template requires Pro and the user no longer has it — e.g. a
   *  lapsed subscription, or a portfolio migrated from a retired premium theme.
   *  The published site keeps rendering; only further edits are nudged. */
  readonly templateLocked = computed(() => {
    const p = this.portfolio();
    return !!p && !canUseTemplate(p.theme.templateId, this.canUsePremiumTemplates());
  });

  readonly isPublished = computed(() => {
    const p = this.portfolio();
    return !!p && p.status === 'published' && p.isPublic;
  });

  readonly hasUnpublishedChanges = computed(() => {
    const p = this.portfolio();
    if (!p || p.status !== 'published') return false;
    return this.dirtySincePublish() || !!p.hasUnpublishedChanges;
  });

  /** Drives the onboarding progress indicator and the dashboard checklist. */
  readonly completeness = computed(() => {
    const p = this.portfolio();
    if (!p) return { done: 0, total: 0, steps: [] as { label: string; done: boolean }[] };
    const hero = p.sections.find(s => s.type === 'hero')?.config as { headline?: string; subheadline?: string; photoUrl?: string } | undefined;
    const has = (type: PortfolioSectionType, test: (c: any) => boolean) => {
      const s = p.sections.find(sec => sec.type === type && sec.enabled);
      return !!s && test(s.config as any);
    };
    const steps = [
      { label: 'Choose a template', done: !!p.theme.templateId },
      { label: 'Add your name and role', done: !!(hero?.headline && hero?.subheadline) },
      { label: 'Add a profile photo', done: !!hero?.photoUrl },
      { label: 'Write your about section', done: has('about', c => !!c.body?.trim()) },
      { label: 'Add skills', done: has('skills', c => (c.groups ?? []).some((g: any) => g.items?.length)) },
      { label: 'Add a project', done: has('projects', c => (c.items ?? []).length > 0) },
      { label: 'Add contact details', done: !!p.email },
      { label: 'Claim your URL', done: !!p.username },
      { label: 'Publish', done: p.status === 'published' && p.isPublic },
    ];
    return { done: steps.filter(s => s.done).length, total: steps.length, steps };
  });

  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  // ── Session-only undo/redo over whole-portfolio snapshots ─────────────────
  // Sections alone are not enough now that theme and SEO are editable from the
  // same workspace; an undo that reverted content but kept a palette change
  // produced a state the user never actually had.
  private undoStack: PortfolioData[] = [];
  private redoStack: PortfolioData[] = [];
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);

  /**
   * Loads the caller's own portfolio (draft), or a blank one to start from.
   *
   * Cached, because the normal path through this feature is dashboard → edit →
   * dashboard and each leg used to re-fetch the same document. Every mutation
   * below invalidates it, so the cache can only ever be stale with respect to
   * another device, never to an edit made here.
   */
  async load(): Promise<void> {
    if (!this.auth.isLoggedIn()) return;
    this.loading.set(true);
    try {
      const res = await firstValueFrom(this.api.getCached<any>('portfolio', CACHE_TTL.DETAIL));
      const doc = res.data?.portfolio;
      this.portfolio.set(doc ? mapServerPortfolio(doc, 'draft') : createBlankPortfolio());
      this.dirtySincePublish.set(false);
    } catch {
      this.portfolio.set(createBlankPortfolio());
    } finally {
      this.loading.set(false);
    }
  }

  /** True when the account has no saved portfolio yet — drives onboarding. */
  readonly isNew = computed(() => !this.portfolio()?._id);

  private scheduleAutosave(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveState.set('saving');
    this.saveTimer = setTimeout(() => void this.persist(), AUTOSAVE_DEBOUNCE_MS);
  }

  private async persist(): Promise<void> {
    const p = this.portfolio();
    // Without a username there is no document to upsert against; the editor
    // surfaces this as "claim your URL to start saving" rather than failing
    // silently on every keystroke.
    if (!p || !p.username) { this.saveState.set('idle'); return; }
    try {
      const res = await firstValueFrom(this.api.put<any>('portfolio', p));
      // The saved document is now the truth; drop the cached pre-save copy
      // so the dashboard does not read back what this just replaced.
      this.api.invalidate('portfolio');
      const saved = res.data?.portfolio;
      if (saved) this.portfolio.set(mapServerPortfolio(saved, 'draft'));
      this.saveState.set('saved');
      this.lastError.set('');
    } catch (err: any) {
      this.saveState.set('error');
      this.lastError.set(describeSaveError(err));
    }
  }

  /** Flushes any pending debounced save immediately. Used before publish/navigation. */
  async saveNow(): Promise<boolean> {
    if (this.saveTimer) { clearTimeout(this.saveTimer); this.saveTimer = null; }
    const p = this.portfolio();
    if (!p || !p.username) return false;
    this.saveState.set('saving');
    try {
      const res = await firstValueFrom(this.api.put<any>('portfolio', p));
      // The saved document is now the truth; drop the cached pre-save copy
      // so the dashboard does not read back what this just replaced.
      this.api.invalidate('portfolio');
      const saved = res.data?.portfolio;
      if (saved) this.portfolio.set(mapServerPortfolio(saved, 'draft'));
      this.saveState.set('saved');
      this.lastError.set('');
      return true;
    } catch (err: any) {
      this.saveState.set('error');
      this.lastError.set(describeSaveError(err));
      return false;
    }
  }

  async publish(): Promise<{ ok: boolean; message?: string }> {
    const p = this.portfolio();
    if (!p?.username) return { ok: false, message: 'Claim your portfolio URL first.' };
    if (!(await this.saveNow())) return { ok: false, message: this.lastError() || 'Save failed, so nothing was published.' };
    try {
      const res = await firstValueFrom(this.api.post<any>('portfolio/publish', {}));
      this.api.invalidate('portfolio');
      const doc = res.data?.portfolio;
      if (doc) this.portfolio.set(mapServerPortfolio(doc, 'draft'));
      this.dirtySincePublish.set(false);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, message: describeSaveError(err) };
    }
  }

  async unpublish(): Promise<boolean> {
    try {
      const res = await firstValueFrom(this.api.post<any>('portfolio/unpublish', {}));
      this.api.invalidate('portfolio');
      const doc = res.data?.portfolio;
      if (doc) this.portfolio.set(mapServerPortfolio(doc, 'draft'));
      return true;
    } catch { return false; }
  }

  /** Re-publishes an unpublished-but-previously-live portfolio. */
  async republish(): Promise<{ ok: boolean; message?: string }> {
    return this.publish();
  }

  async checkUsername(username: string): Promise<void> {
    const u = username.trim().toLowerCase();
    if (!u || u.length < 3) { this.usernameStatus.set('idle'); return; }
    if (!/^[a-z0-9_-]{3,50}$/.test(u)) { this.usernameStatus.set('invalid'); return; }
    if (u === this.portfolio()?.username) { this.usernameStatus.set('idle'); return; }
    this.usernameStatus.set('checking');
    try {
      const res = await firstValueFrom(this.api.get<any>(`portfolio/check-username/${u}`));
      this.usernameStatus.set(res.data?.available ? 'available' : 'taken');
    } catch { this.usernameStatus.set('idle'); }
  }

  // ── Mutation plumbing ─────────────────────────────────────────────────────

  private mutate(fn: (p: PortfolioData) => PortfolioData, recordHistory = true): void {
    let changed = false;
    this.portfolio.update(p => {
      if (!p) return p;
      changed = true;
      if (recordHistory) this.pushHistory(p);
      return fn(p);
    });
    if (changed) {
      this.dirtySincePublish.set(true);
      this.scheduleAutosave();
    }
  }

  private pushHistory(snapshot: PortfolioData): void {
    this.undoStack.push(clone(snapshot));
    if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
    this.redoStack = [];
    this.canUndo.set(true);
    this.canRedo.set(false);
  }

  undo(): void {
    const p = this.portfolio();
    const prev = this.undoStack.pop();
    if (!p || !prev) return;
    this.redoStack.push(clone(p));
    this.portfolio.set(prev);
    this.canUndo.set(this.undoStack.length > 0);
    this.canRedo.set(true);
    this.dirtySincePublish.set(true);
    this.scheduleAutosave();
  }

  redo(): void {
    const p = this.portfolio();
    const next = this.redoStack.pop();
    if (!p || !next) return;
    this.undoStack.push(clone(p));
    this.portfolio.set(next);
    this.canRedo.set(this.redoStack.length > 0);
    this.canUndo.set(true);
    this.dirtySincePublish.set(true);
    this.scheduleAutosave();
  }

  // ── Selection ─────────────────────────────────────────────────────────────

  selectSection(id: string | null): void {
    this.selectedSectionId.set(id);
  }

  // ── Identity / SEO ────────────────────────────────────────────────────────

  updateIdentity(patch: Partial<PortfolioData>): void {
    this.mutate(p => ({ ...p, ...patch }));
  }

  /** Keystroke-level identity edits, coalesced into one undo step. */
  updateIdentityTyped(patch: Partial<PortfolioData>): void {
    this.openTypingWindow();
    this.mutate(p => ({ ...p, ...patch }), false);
  }

  // ── Theme ─────────────────────────────────────────────────────────────────

  updateTheme(patch: Partial<PortfolioTheme>): void {
    this.mutate(p => ({ ...p, theme: { ...p.theme, ...patch } }));
  }

  /**
   * Switches template without touching content.
   *
   * The new template's design defaults are applied on top, because a layout
   * designed around a serif masthead looks broken wearing the previous
   * template's mono stack. Content sections are untouched — that is the
   * "change template without losing content" guarantee.
   */
  selectTemplate(templateId: string): { ok: boolean; message?: string } {
    if (!canUseTemplate(templateId, this.canUsePremiumTemplates())) {
      return { ok: false, message: 'That template is part of Pro.' };
    }
    const meta = getTemplateMeta(templateId);
    this.mutate(p => ({ ...p, theme: { ...p.theme, ...meta.defaults, templateId: meta.id } }));
    return { ok: true };
  }

  // ── Sections ──────────────────────────────────────────────────────────────

  /** Section types that can still be added — singular ones drop out once used. */
  readonly availableSectionTypes = computed(() => {
    const present = new Set((this.portfolio()?.sections ?? []).map(s => s.type));
    return (['about', 'skills', 'experience', 'education', 'projects', 'services',
      'achievements', 'certifications', 'testimonials', 'resume', 'blog',
      'contact', 'social', 'custom'] as PortfolioSectionType[])
      .filter(type => !(sectionMeta(type).singular && present.has(type)));
  });

  addSection(type: PortfolioSectionType): string | null {
    if (sectionMeta(type).singular && this.portfolio()?.sections.some(s => s.type === type)) return null;
    const section = createDefaultSection(type);
    this.mutate(p => ({ ...p, sections: [...p.sections, section] }));
    this.selectedSectionId.set(section.id);
    return section.id;
  }

  removeSection(id: string): void {
    const sections = this.portfolio()?.sections ?? [];
    const target = sections.find(s => s.id === id);
    // Hero is the page's own identity and is never removable. If data somehow
    // holds more than one (a since-fixed duplication bug), the extras stay
    // removable so a user can self-heal rather than being stuck.
    if (target?.type === 'hero' && sections.filter(s => s.type === 'hero').length <= 1) return;
    this.mutate(p => ({ ...p, sections: p.sections.filter(s => s.id !== id) }));
    if (this.selectedSectionId() === id) this.selectedSectionId.set(null);
  }

  duplicateSection(id: string): void {
    this.mutate(p => {
      const index = p.sections.findIndex(s => s.id === id);
      if (index === -1) return p;
      const source = p.sections[index];
      if (sectionMeta(source.type).singular) return p;
      const copy: PortfolioSection = { ...source, id: uid(source.type), config: clone(source.config) };
      const sections = [...p.sections];
      sections.splice(index + 1, 0, copy);
      return { ...p, sections };
    });
  }

  reorderSections(newOrder: PortfolioSection[]): void {
    this.mutate(p => ({ ...p, sections: newOrder }));
  }

  moveSection(id: string, delta: number): void {
    this.mutate(p => {
      const from = p.sections.findIndex(s => s.id === id);
      const to = from + delta;
      if (from === -1 || to < 0 || to >= p.sections.length) return p;
      const sections = [...p.sections];
      const [moved] = sections.splice(from, 1);
      sections.splice(to, 0, moved);
      return { ...p, sections };
    });
  }

  toggleSectionEnabled(id: string): void {
    this.mutate(p => ({
      ...p,
      sections: p.sections.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s),
    }));
  }

  // ── Section content ───────────────────────────────────────────────────────

  private typingWindowOpen = false;
  private typingTimer: ReturnType<typeof setTimeout> | null = null;

  /** Groups a burst of keystrokes into a single undo step instead of one per
   *  character, by recording history on the first keystroke of a burst only. */
  private openTypingWindow(): void {
    if (!this.typingWindowOpen) {
      const p = this.portfolio();
      if (p) this.pushHistory(p);
      this.typingWindowOpen = true;
    }
    if (this.typingTimer) clearTimeout(this.typingTimer);
    this.typingTimer = setTimeout(() => { this.typingWindowOpen = false; }, 800);
  }

  updateSectionConfig<T extends object>(id: string, patch: Partial<T>): void {
    this.openTypingWindow();
    this.mutate(p => ({
      ...p,
      sections: p.sections.map(s => s.id === id ? { ...s, config: { ...s.config, ...patch } } : s),
    }), false);
  }

  /** Structural config changes (add/remove/reorder an entry) get their own
   *  undo step — grouping them with typing made undo unpredictable. */
  setSectionConfig<T extends object>(id: string, patch: Partial<T>): void {
    this.typingWindowOpen = false;
    this.mutate(p => ({
      ...p,
      sections: p.sections.map(s => s.id === id ? { ...s, config: { ...s.config, ...patch } } : s),
    }));
  }

  updateSectionStyle(id: string, patch: Partial<PortfolioBlockStyle>): void {
    this.mutate(p => ({
      ...p,
      sections: p.sections.map(s => s.id === id ? { ...s, style: { ...s.style, ...patch } } : s),
    }));
  }

  /** Seeds a brand-new portfolio and saves it, ending onboarding step one. */
  async createWith(username: string, templateId: string): Promise<{ ok: boolean; message?: string }> {
    const meta = getTemplateMeta(templateId);
    if (!canUseTemplate(meta.id, this.canUsePremiumTemplates())) {
      return { ok: false, message: 'That template is part of Pro.' };
    }
    const blank = createBlankPortfolio();
    this.portfolio.set({
      ...blank,
      username: username.trim().toLowerCase(),
      theme: { ...blank.theme, ...meta.defaults, templateId: meta.id },
    });
    const saved = await this.saveNow();
    return saved ? { ok: true } : { ok: false, message: this.lastError() || 'Could not create your portfolio.' };
  }
}
