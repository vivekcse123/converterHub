import { IconName } from './icon-paths.data';

export interface DashboardNavItem {
  id: string;
  label: string;
  icon: IconName;
  /** Route relative to `/dashboard`, unless `external` is true (then absolute). */
  route: string;
  group: string;
  /** True for real, already-built pages that live outside `/dashboard/*` (e.g. Job Tracker). */
  external?: boolean;
}

/**
 * Sidebar + command palette navigation source of truth. Phase 1 only lists
 * entries with a real, built page — the full ~18-item information
 * architecture (Resume/Portfolio/Converter/AI dashboards, My Projects,
 * Templates, Media Library, Downloads, Published Sites, Analytics, Billing,
 * Notifications, Team, API Keys, Integrations, Settings, Help) is added here
 * incrementally as each later phase lands its route — never as a dead link.
 */
export const DASHBOARD_NAV: DashboardNavItem[] = [
  { id: 'home', label: 'Dashboard', icon: 'dashboard', route: '', group: 'Overview' },
  { id: 'analytics', label: 'Analytics', icon: 'bar-chart-2', route: 'analytics', group: 'Overview' },

  { id: 'resumes', label: 'My Resumes', icon: 'file-text', route: 'resumes', group: 'Workspace' },
  // Portfolio management already has a complete page of its own at
  // /portfolio/dashboard (publish, unpublish, change template, copy URL,
  // visitors). This links to it rather than building a second one that would
  // drift out of step with it.
  { id: 'portfolio', label: 'My Portfolio', icon: 'layout-grid', route: '/portfolio/dashboard', group: 'Workspace', external: true },
  { id: 'documents', label: 'My Documents', icon: 'folder', route: 'documents', group: 'Workspace' },
  { id: 'inbox', label: 'Enquiries', icon: 'mail', route: 'inbox', group: 'Workspace' },
  { id: 'job-tracker', label: 'Job Tracker', icon: 'briefcase', route: 'job-tracker', group: 'Workspace' },

  { id: 'plan', label: 'Plan & Features', icon: 'shield-check', route: 'plan', group: 'Account' },
  { id: 'billing', label: 'Billing', icon: 'credit-card', route: 'billing', group: 'Account' },
  { id: 'settings', label: 'Settings', icon: 'settings', route: 'settings', group: 'Account' },
  { id: 'help', label: 'Help', icon: 'help-circle', route: 'help', group: 'Account' },
];

export function dashboardNavHref(item: DashboardNavItem): string {
  if (item.external) return item.route;
  return item.route ? `/dashboard/${item.route}` : '/dashboard';
}

export interface DashboardQuickAction {
  id: string;
  label: string;
  description: string;
  icon: IconName;
  /** Absolute app route (outside `/dashboard`). */
  route: string;
}

/** Shared by Dashboard Home's Quick Actions grid and the command palette. */
export const DASHBOARD_QUICK_ACTIONS: DashboardQuickAction[] = [
  { id: 'new-resume', label: 'New Resume', description: 'Start a fresh resume from a template', icon: 'file-text', route: '/resume-builder' },
  { id: 'new-portfolio', label: 'New Portfolio', description: 'Build your personal portfolio site', icon: 'layout-grid', route: '/portfolio/edit' },
  { id: 'convert-file', label: 'Convert File', description: 'Browse 37+ free conversion tools', icon: 'refresh', route: '/tools' },
  { id: 'cover-letter', label: 'Generate Cover Letter', description: 'AI-assisted cover letter for any role', icon: 'send', route: '/resume-builder/cover-letter' },
  { id: 'ats-review', label: 'AI Resume Review', description: 'Get an ATS score and AI suggestions', icon: 'sparkles', route: '/resume-builder' },
  { id: 'ai-portfolio', label: 'AI Portfolio', description: 'Let AI draft your portfolio bio & projects', icon: 'sparkles', route: '/portfolio/edit' },
  { id: 'browse-templates', label: 'Browse Templates', description: '77 ATS-friendly resume templates', icon: 'grid', route: '/resume-templates' },
  { id: 'job-tracker', label: 'Track a Job Application', description: 'Log applications and interview stages', icon: 'briefcase', route: '/dashboard/job-tracker' },
  { id: 'pdf-to-word', label: 'PDF to Word', description: 'Convert a PDF into an editable document', icon: 'file-text', route: '/pdf-to-word' },
  { id: 'word-to-pdf', label: 'Word to PDF', description: 'Turn a Word document into a PDF', icon: 'file-check', route: '/word-to-pdf' },
  { id: 'merge-pdf', label: 'Merge PDF', description: 'Combine several PDFs into one file', icon: 'layers', route: '/organize-pdf' },
  { id: 'split-pdf', label: 'Split PDF', description: 'Separate a PDF into individual pages', icon: 'scissors', route: '/organize-pdf' },
  { id: 'compress-pdf', label: 'Compress PDF', description: 'Shrink a PDF without wrecking quality', icon: 'archive', route: '/compress' },
  { id: 'bg-remover', label: 'Remove Image Background', description: 'Cut out a background in your browser', icon: 'image', route: '/background-remover' },
  { id: 'image-editor', label: 'Image Editor', description: 'Crop, resize and adjust an image', icon: 'crop', route: '/image-editor' },
];
