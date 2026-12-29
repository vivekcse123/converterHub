import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';

/**
 * Portfolio builder routes — deliberately split into a public half and a
 * private half.
 *
 * The bug this layout fixes: `path: ''` used to be the authenticated dashboard
 * and carried `authGuard`, so `/portfolio` — the URL the site header, footer,
 * homepage and product menu all point at — answered a logged-out visitor with a
 * redirect to `/login`. A first-time visitor could never find out what the
 * product was, because the front door was the private back office.
 *
 * So the guard is attached per route, never to the parent. `/portfolio` in
 * `app.routes.ts` has no `canActivate` of its own, and must not acquire one:
 * a guard on the parent would re-break every public child beneath it.
 *
 *   PUBLIC                              AUTH REQUIRED
 *   ''              landing             'dashboard'  manage / publish
 *   'templates'     gallery             'edit'       the builder itself
 *   'templates/:id' live preview
 *
 * Ordering matters: 'templates/:id' is declared after 'templates' so the
 * literal path wins, and the dashboard moved from '' to 'dashboard' rather
 * than being removed — only its address changed.
 *
 * `authGuard`, not `proGuard`, on the private half. Two of the five templates
 * are free to build and publish on; Pro gates the three premium templates,
 * enforced per-template by `canUseTemplate` in the UI and by the server on
 * save. Gating the whole route on Pro would make "2 free templates"
 * meaningless.
 */
export const portfolioBuilderRoutes: Routes = [
  // ── Public ────────────────────────────────────────────────────────────────
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/portfolio-landing.component').then(m => m.PortfolioLandingComponent),
    title: 'Portfolio Website Builder | ApnaConverter',
    data: {
      description:
        'Create a professional portfolio website without coding. Five designer templates, ' +
        'full design control and your own public URL. Two templates free.',
    },
  },
  {
    path: 'templates',
    loadComponent: () =>
      import('./pages/gallery/template-gallery.component').then(m => m.TemplateGalleryComponent),
    title: 'Portfolio Templates | ApnaConverter',
    data: {
      description:
        'Five professionally designed portfolio website templates, previewed live with real sample content.',
    },
  },
  {
    path: 'templates/:id',
    loadComponent: () =>
      import('./pages/preview/template-preview-page.component').then(m => m.TemplatePreviewPageComponent),
    title: 'Portfolio Template Preview | ApnaConverter',
    data: {
      // The preview renders a whole website; the site header and footer around
      // it would read as part of that website.
      hideShell: true,
      description:
        'Preview a portfolio template full-screen at desktop, tablet and mobile widths.',
    },
  },

  // ── Authenticated ─────────────────────────────────────────────────────────
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/dashboard/portfolio-dashboard.component').then(m => m.PortfolioDashboardComponent),
    canActivate: [authGuard],
    title: 'My Portfolio | ApnaConverter',
    data: {
      description:
        'Manage your portfolio website — publish, unpublish, share your public URL and track visitors.',
    },
  },
  {
    path: 'edit',
    loadComponent: () =>
      import('./pages/editor/portfolio-editor.component').then(m => m.PortfolioEditorComponent),
    canActivate: [authGuard],
    title: 'Portfolio Editor | ApnaConverter',
    data: {
      hideShell: true,
      description:
        'Build a professional portfolio website with live preview, drag-and-drop sections and no code.',
    },
  },
];
