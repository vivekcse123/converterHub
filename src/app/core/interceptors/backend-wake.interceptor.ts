import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, throwError, timer } from 'rxjs';
import { catchError, finalize, retry } from 'rxjs/operators';
import { environment } from 'src/environments/environment';
import { BackendWakeService } from '../services/backend-wake.service';

/**
 * Rides out a Render free-tier cold start instead of surfacing it as an error.
 *
 * A sleeping instance does not refuse the connection cleanly. Render holds the
 * request while the container starts, then either returns a 502/503/504 from
 * its edge or the socket dies and the browser reports status 0. All of those
 * are transient: the instance is, by then, on its way up. Retrying a couple of
 * times with a gap turns a visible failure into a slow success.
 *
 * Three deliberate limits:
 *
 * 1. **Only idempotent methods.** GET and HEAD only. A retried POST could
 *    create a second Razorpay order or a second conversion job, so a payment
 *    or a mutation fails fast and is left to the caller. Getting a download
 *    cheaply is not worth charging someone twice.
 *
 * 2. **Only cold-start-shaped failures.** Status 0, 502, 503 and 504. A 4xx is
 *    an answer - the server is awake and saying no - and retrying it would just
 *    repeat a request that will never succeed. A 500 is a real bug and is left
 *    visible rather than being masked by a retry.
 *
 * 3. **Bounded.** Two retries, with a 2s then 5s gap, so a genuinely dead
 *    backend costs about seven seconds rather than an unbounded loop. The
 *    brief's "no aggressive ping loops" applies here too: this reacts to a
 *    request the user already made, it never polls on its own.
 *
 * Nothing runs during prerendering, where there is no user to wait and a
 * retry would only slow the build.
 */

const COLD_START_STATUSES = new Set([0, 502, 503, 504]);
const RETRY_DELAYS_MS = [2_000, 5_000];

export const backendWakeInterceptor: HttpInterceptorFn = (req, next) => {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const wake = inject(BackendWakeService);

  const isApiCall = req.url.startsWith(environment.apiUrl);
  const isIdempotent = req.method === 'GET' || req.method === 'HEAD';

  if (!isBrowser || !isApiCall || !isIdempotent) return next(req);

  let announced = false;

  return next(req).pipe(
    retry({
      count: RETRY_DELAYS_MS.length,
      delay: (error: unknown, retryCount: number) => {
        const status = error instanceof HttpErrorResponse ? error.status : -1;
        if (!COLD_START_STATUSES.has(status)) {
          // Not a cold start - rethrow so `retry` stops and the caller sees it.
          return throwError(() => error);
        }
        if (!announced) {
          // Count this cycle once, no matter how many attempts it takes, so
          // the indicator reflects requests in flight rather than attempts.
          wake.beginWake(retryCount);
          announced = true;
        }
        return timer(RETRY_DELAYS_MS[retryCount - 1] ?? 5_000);
      },
    }),
    catchError((err) => throwError(() => err)),
    finalize(() => { if (announced) wake.endWake(); }),
  ) as Observable<never>;
};
