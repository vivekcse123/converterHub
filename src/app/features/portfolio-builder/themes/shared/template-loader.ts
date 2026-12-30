import { Injector, Signal, Type, effect, inject, signal, untracked } from '@angular/core';
import { TemplateId, resolveTemplateId } from '../../models/portfolio.model';
import { getTemplateMeta } from '../../data/portfolio-templates.data';

type ThemeComponent = Type<{ portfolio: unknown }>;

/**
 * Resolves a template id to its component, importing it on first use.
 *
 * The five themes used to be static imports in `portfolio-templates.data.ts`,
 * so every route that so much as read the registry pulled a 204 KB chunk
 * holding all five. `/p/<username>` renders one template. The editor renders
 * one. Only the gallery and the landing page need more than one, and even they
 * need them one at a time as the user scrolls.
 *
 * Two layers of memoisation, because they solve different problems:
 *   - `resolved` holds components that have finished importing, so a caller can
 *     have one *synchronously*. Without it, switching templates in the editor
 *     would blank the preview for a frame on every switch, including back to a
 *     template already loaded.
 *   - `inFlight` holds the promise while an import is still running, so five
 *     thumbnails mounting in the same tick share one import instead of five.
 *
 * The cache is module-level and never evicted. It is bounded by the number of
 * templates (five), and a theme component, once downloaded, cannot become
 * stale — the chunk name is content-hashed, so a deploy produces a new URL
 * rather than new contents at the old one.
 */
const resolved = new Map<TemplateId, ThemeComponent>();
const inFlight = new Map<TemplateId, Promise<ThemeComponent>>();

/** Loads a template's component, or returns it immediately if already loaded. */
export function loadTemplateComponent(rawId: string | null | undefined): Promise<ThemeComponent> {
  // Normalise first: `resolveTemplateId` maps the retired v2 names
  // (aurora, folio, noir…) onto the five that exist, so a legacy portfolio
  // caches under the id it will actually render as.
  const id = resolveTemplateId(rawId);
  const ready = resolved.get(id);
  if (ready) return Promise.resolve(ready);

  const pending = inFlight.get(id);
  if (pending) return pending;

  const promise = getTemplateMeta(id)
    .load()
    .then((component) => {
      resolved.set(id, component);
      inFlight.delete(id);
      return component;
    })
    .catch((err) => {
      // Let the next caller retry rather than caching the failure forever. A
      // chunk request can fail on a flaky connection, and a portfolio that
      // stays permanently blank afterwards is the worst outcome available.
      inFlight.delete(id);
      throw err;
    });

  inFlight.set(id, promise);
  return promise;
}

/** The component for `id` if it is already loaded, else null. Never imports. */
export function peekTemplateComponent(rawId: string | null | undefined): ThemeComponent | null {
  return resolved.get(resolveTemplateId(rawId)) ?? null;
}

/**
 * A signal that tracks `id` and holds its component once loaded, or null while
 * it loads.
 *
 * `ngComponentOutlet` accepts null and renders nothing, so a caller with no
 * loading state of its own can bind this directly and get an empty frame rather
 * than an error.
 *
 * Call it from a field initialiser or a constructor — it registers an `effect`,
 * so it needs an injection context. Pass `injector` explicitly to call it from
 * anywhere else.
 *
 * (An earlier version did this inside a `computed`, which Angular rejects at
 * runtime with NG0600: a computed may not write to a signal.)
 */
export function templateComponentSignal(
  id: Signal<string | null | undefined>,
  injector?: Injector,
): Signal<ThemeComponent | null> {
  const resolvedId = injector ?? inject(Injector);
  const loaded = signal<ThemeComponent | null>(null);

  effect(() => {
    const next = id() ?? null;

    if (next === null) {
      untracked(() => loaded.set(null));
      return;
    }

    // A template already in the cache is applied synchronously, so switching
    // back to one does not blank the preview for a frame.
    const ready = peekTemplateComponent(next);
    if (ready) {
      untracked(() => loaded.set(ready));
      return;
    }

    untracked(() => loaded.set(null));
    loadTemplateComponent(next)
      .then((component) => {
        // Ignore a late arrival for a template the caller has since moved off,
        // or fast switching can land the wrong one.
        if (resolveTemplateId(untracked(id)) === resolveTemplateId(next)) loaded.set(component);
      })
      .catch(() => { /* outlet stays empty; the caller shows its own state */ });
  }, { injector: resolvedId });

  return loaded.asReadonly();
}
