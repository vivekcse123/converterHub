import { Injectable, computed, signal } from '@angular/core';

/**
 * Tracks whether the backend is currently being woken from sleep.
 *
 * Render's free tier spins an instance down after ~15 minutes of inactivity.
 * The next request then does not fail outright - it hangs while the container
 * is rebuilt and the Node process boots, which from the browser looks exactly
 * like a dead server for anywhere up to a minute. That is the single biggest
 * contributor to "clicking does nothing", and no amount of frontend
 * optimisation can remove it, because nothing has reached the application yet.
 *
 * What the frontend *can* do is stop presenting it as a failure. The wake
 * interceptor reports in here when a request fails in the shape a sleeping
 * instance produces, so the UI can say "starting the server" instead of
 * showing a generic error or, worse, nothing at all.
 *
 * This is observed state, never a guess: `waking` is set from a real failed
 * request and cleared by a real successful one. It is not a timer and not a
 * prediction, so it cannot claim the backend is waking when it is simply down.
 */
@Injectable({ providedIn: 'root' })
export class BackendWakeService {
  /** Requests currently inside a retry cycle. */
  private readonly pending = signal(0);

  /** Which retry attempt the most recent cycle is on (1-based, 0 = none). */
  private readonly _attempt = signal(0);

  /** True while at least one request is being retried against a cold backend. */
  readonly waking = computed(() => this.pending() > 0);
  readonly attempt = this._attempt.asReadonly();

  /** Set once a request has failed in a cold-start-shaped way. */
  beginWake(attempt: number): void {
    this._attempt.set(attempt);
    this.pending.update((n) => n + 1);
  }

  /** Called whether the retry eventually succeeded or gave up. */
  endWake(): void {
    this.pending.update((n) => Math.max(0, n - 1));
    if (this.pending() === 0) this._attempt.set(0);
  }
}
