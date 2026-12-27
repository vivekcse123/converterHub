import { ApplicationConfig } from '@angular/core';
import { provideRouter, withInMemoryScrolling, withPreloading } from '@angular/router';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideClientHydration } from '@angular/platform-browser';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { loadingInterceptor } from './core/interceptors/loading.interceptor';
import { SelectivePreloadingStrategy } from './core/router/selective-preload.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' }),
      withPreloading(SelectivePreloadingStrategy)
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor, loadingInterceptor])
    ),
    // Nothing in this app imports @angular/animations or declares an
    // `animations: []` block — every transition is a Tailwind keyframe. The
    // eager provider was therefore shipping the whole animation engine in the
    // initial bundle for no consumer. The async provider keeps the tokens
    // available (so CDK or any future use still works) but defers the payload.
    provideAnimationsAsync(),
    provideClientHydration(),
  ],
};
