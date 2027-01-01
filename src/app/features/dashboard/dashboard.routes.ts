import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';
import { proGuard } from '../../core/guards/pro.guard';

export const DASHBOARD_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./dashboard-shell.component').then((m) => m.DashboardShellComponent),
    canActivate: [authGuard],
    data: { hideShell: true },
    children: [
      {
        path: '',
        loadComponent: () => import('./pages/home/dashboard-home.component').then((m) => m.DashboardHomeComponent),
        title: 'Dashboard | ApnaConverter',
        data: { description: 'Your ApnaConverter dashboard: resumes, portfolios, conversions, and account overview.' },
      },
      {
        path: 'job-tracker',
        loadComponent: () => import('../resume-builder/pages/job-tracker/job-tracker.component').then((m) => m.JobTrackerComponent),
        canActivate: [proGuard],
        title: 'Job Application Tracker | ApnaConverter',
        data: { description: 'Track every job application, interview, and offer in one place. Pro feature.' },
      },
      {
        path: 'resumes',
        loadComponent: () => import('./pages/resumes/dashboard-resumes.component').then((m) => m.DashboardResumesComponent),
        title: 'My Resumes | ApnaConverter',
        data: { description: 'Every resume saved in this browser: edit, duplicate, rename or delete.' },
      },
      {
        path: 'documents',
        loadComponent: () => import('./pages/documents/dashboard-documents.component').then((m) => m.DashboardDocumentsComponent),
        title: 'My Documents | ApnaConverter',
        data: { description: 'Every file you have converted, with its status and output.' },
      },
      {
        path: 'inbox',
        loadComponent: () => import('./pages/inbox/dashboard-inbox.component').then((m) => m.DashboardInboxComponent),
        title: 'Enquiries | ApnaConverter',
        data: { description: 'Messages sent through the contact form on your portfolio.' },
      },
      {
        path: 'analytics',
        loadComponent: () => import('./pages/analytics/dashboard-analytics.component').then((m) => m.DashboardAnalyticsComponent),
        title: 'Usage Analytics | ApnaConverter',
        data: { description: 'Your activity across every tool on ApnaConverter.' },
      },
      {
        path: 'help',
        loadComponent: () => import('./pages/help/dashboard-help.component').then((m) => m.DashboardHelpComponent),
        title: 'Help & Support | ApnaConverter',
        data: { description: 'Answers to common questions about resumes, portfolios, plans and conversions.' },
      },
      {
        path: 'plan',
        loadComponent: () => import('./pages/plan/dashboard-plan.component').then((m) => m.DashboardPlanComponent),
        title: 'Plan & Features | ApnaConverter',
        data: { description: 'What your ApnaConverter plan includes, what it does not, and what is free for everyone.' },
      },
      {
        path: 'billing',
        loadComponent: () => import('./pages/billing/dashboard-billing.component').then((m) => m.DashboardBillingComponent),
        title: 'Billing | ApnaConverter',
        data: { description: 'Manage your ApnaConverter subscription and view your payment history.' },
      },
      {
        path: 'settings',
        loadComponent: () => import('./pages/settings/dashboard-settings.component').then((m) => m.DashboardSettingsComponent),
        title: 'Settings | ApnaConverter',
        data: { description: 'Manage your ApnaConverter profile, password, and appearance preferences.' },
      },
    ],
  },
];
