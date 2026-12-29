import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { environment } from 'src/environments/environment';

declare const google: any;

const GIS_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Wraps Google Identity Services' OAuth2 token client so a custom-styled
 * "Continue with Google" button can trigger the consent popup directly
 * (google.accounts.id's One Tap flow can't be reliably triggered on click —
 * it's a passive prompt, not a button-driven flow).
 */
@Injectable({ providedIn: 'root' })
export class GoogleAuthService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private tokenClient: any = null;
  /** In-flight/completed GIS script load, so concurrent clicks share one fetch. */
  private gisLoad: Promise<void> | null = null;

  /** Resolves with a Google OAuth2 access token once the user grants consent. */
  signIn(): Promise<string> {
    if (!this.isBrowser) return Promise.reject(new Error('Google sign-in is only available in the browser'));

    return new Promise((resolve, reject) => {
      this.waitForGis()
        .then(() => {
          const client = this.getTokenClient(resolve, reject);
          client.requestAccessToken();
        })
        .catch(reject);
    });
  }

  private getTokenClient(resolve: (token: string) => void, reject: (err: Error) => void): any {
    // A fresh client per call keeps the resolve/reject pair correct for each attempt.
    this.tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: environment.googleClientId,
      scope: 'openid email profile',
      callback: (response: any) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error));
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err: any) => {
        reject(new Error(err?.message || 'Google sign-in was cancelled'));
      },
    });
    return this.tokenClient;
  }

  /**
   * Loads the Google Identity Services script on first use.
   *
   * This used to be a <script> tag in index.html, which cost every visitor
   * 105 kB (89 kB of it unused) on every page — including the landing page and
   * all 38 tool pages, none of which can sign in. Only the auth pages ever
   * call signIn(), so the script is fetched here instead, the first time it is
   * actually needed.
   */
  private waitForGis(): Promise<void> {
    if (typeof google !== 'undefined' && google?.accounts?.oauth2) return Promise.resolve();
    return (this.gisLoad ??= this.loadGis());
  }

  private loadGis(): Promise<void> {
    return new Promise((resolve, reject) => {
      const fail = () => {
        // Allow a later attempt to retry rather than caching the failure.
        this.gisLoad = null;
        reject(new Error('Google Sign-In failed to load. Check your connection and try again.'));
      };

      // Reuse the tag if something else already injected it.
      let script = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = GIS_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      // `load` only tells us the file arrived; poll briefly for the global to
      // be initialised, which is what the caller actually depends on.
      const start = Date.now();
      const timeoutMs = 10000;
      const poll = setInterval(() => {
        if (typeof google !== 'undefined' && google?.accounts?.oauth2) {
          clearInterval(poll);
          resolve();
        } else if (Date.now() - start > timeoutMs) {
          clearInterval(poll);
          fail();
        }
      }, 100);

      script.addEventListener('error', () => { clearInterval(poll); fail(); }, { once: true });
    });
  }
}
