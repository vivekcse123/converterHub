import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, throwError } from 'rxjs';
import { catchError, shareReplay } from 'rxjs/operators';

interface CacheEntry {
  /** Hot observable shared by every subscriber of this key. */
  stream$: Observable<unknown>;
  expiresAt: number;
}

/** Keeps the map bounded if a caller ever caches a high-cardinality key. */
const MAX_ENTRIES = 100;

/**
 * Small TTL cache for GET responses, so navigating between pages doesn't
 * re-request data that hasn't changed.
 *
 * It solves two distinct problems with one entry:
 *   - de-duplication: two components asking for the same URL in the same tick
 *     share a single in-flight request (shareReplay(1)), instead of both
 *     hitting the network. The dashboard home page and the command palette's
 *     dashboard source both request `history?page=1&limit=6`, which was two
 *     identical round-trips every time the dashboard opened.
 *   - re-use: a response stays warm for its TTL, so going dashboard → tools →
 *     dashboard doesn't refetch.
 *
 * Safety rules this deliberately enforces:
 *   - Caching is **opt-in per call site**, never applied to every GET. Payment,
 *     entitlement and auth responses must stay live.
 *   - Nothing is cached during server-side rendering. An SSR process is shared
 *     by every visitor, so a cache there could serve one user's response to
 *     another. On the server every read is a straight pass-through.
 *   - `clear()` is called on every login and logout, so a cached response can
 *     never outlive the account it was fetched for.
 */
@Injectable({ providedIn: 'root' })
export class HttpCacheService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly entries = new Map<string, CacheEntry>();

  /** Hit/miss counters, surfaced for verification. */
  private hits = 0;
  private misses = 0;

  /**
   * Returns a cached stream for `key`, or subscribes to `factory` and caches
   * the result for `ttlMs`.
   */
  get<T>(key: string, factory: () => Observable<T>, ttlMs: number): Observable<T> {
    if (!this.isBrowser) return factory();

    const existing = this.entries.get(key);
    if (existing && existing.expiresAt > Date.now()) {
      this.hits++;
      return existing.stream$ as Observable<T>;
    }

    this.misses++;
    const stream$ = factory().pipe(
      // A failed request must not be served as a cached success for the rest
      // of the TTL — evict so the next caller retries against the network.
      catchError((err) => {
        this.entries.delete(key);
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    this.prune();
    this.entries.set(key, { stream$, expiresAt: Date.now() + ttlMs });
    return stream$;
  }

  /** Drops one key, or every key matching a prefix. Use after a mutation. */
  invalidate(keyOrPrefix: string): void {
    if (this.entries.delete(keyOrPrefix)) return;
    for (const key of [...this.entries.keys()]) {
      if (key.startsWith(keyOrPrefix)) this.entries.delete(key);
    }
  }

  /** Drops everything. Called on login and logout — never leak across accounts. */
  clear(): void {
    this.entries.clear();
  }

  /** Cache effectiveness, for before/after measurement. */
  stats(): { hits: number; misses: number; size: number; hitRate: number } {
    const total = this.hits + this.misses;
    return {
      hits: this.hits,
      misses: this.misses,
      size: this.entries.size,
      hitRate: total ? +(this.hits / total).toFixed(3) : 0,
    };
  }

  /** Evicts expired entries, then the oldest ones if still over the cap. */
  private prune(): void {
    const now = Date.now();
    for (const [key, entry] of this.entries) {
      if (entry.expiresAt <= now) this.entries.delete(key);
    }
    while (this.entries.size >= MAX_ENTRIES) {
      const oldest = this.entries.keys().next();
      if (oldest.done) break;
      this.entries.delete(oldest.value);
    }
  }
}
