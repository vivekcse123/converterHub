import {
  DEFAULT_THEME, PortfolioData, PortfolioSection, PortfolioSectionType, createDefaultSection,
} from '../models/portfolio.model';
import { getTemplateMeta } from './portfolio-templates.data';

/**
 * One realistic, fully-populated portfolio used to render the template gallery.
 *
 * The gallery previews are genuine renders of the same components the public
 * site uses, so they need genuine content — a template shown with empty
 * sections tells a customer nothing about whether they'd like it. This is
 * clearly a sample persona for previewing templates, never presented as a real
 * customer's work or merged into anyone's portfolio.
 *
 * It covers every section type the builder supports, so switching the preview
 * between templates exercises each one's full range rather than just a hero.
 */

const IMG = {
  portrait: 'https://images.unsplash.com/photo-1633332755192-727a05c4013d?w=600&h=750&fit=crop&crop=faces',
  work1: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=900&h=600&fit=crop',
  work2: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=900&h=600&fit=crop',
  work3: 'https://images.unsplash.com/photo-1559028012-481c04fa702d?w=900&h=600&fit=crop',
  studio: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&h=850&fit=crop&crop=faces',
  avatar1: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=160&h=160&fit=crop&crop=faces',
  avatar2: 'https://images.unsplash.com/photo-1568602471122-7832951cc4c5?w=160&h=160&fit=crop&crop=faces',
  post: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&h=450&fit=crop',
};

/** Builds a section of `type` with demo config merged over the real defaults,
 *  so a preview section can never be missing a field a template reads. */
function demo<T extends object>(type: PortfolioSectionType, id: string, config: T): PortfolioSection {
  const base = createDefaultSection(type);
  return { ...base, id, config: { ...(base.config as object), ...config } as PortfolioSection['config'] };
}

const DEMO_SECTIONS: PortfolioSection[] = [
  demo('hero', 'demo-hero', {
    headline: 'Alex Rivera',
    subheadline: 'Product engineer and design partner. I build fast, accessible web products — from first prototype to production scale.',
    photoUrl: IMG.portrait,
    ctaLabel: 'View my work',
    ctaUrl: '#demo-projects',
    secondaryCtaLabel: 'Download CV',
    secondaryCtaUrl: '#demo-resume',
    resumeCtaEnabled: true,
    availability: 'Available for new projects',
    locationLabel: 'Bengaluru, India',
  }),

  demo('about', 'demo-about', {
    body: "I'm a product engineer with eight years spent shipping software that people actually use — two early-stage startups, one scale-up, and a steady line of independent client work in between.\n\nI care about the unglamorous parts: page weight, keyboard access, error states, and the handful of decisions that make a product feel considered rather than assembled.",
    highlights: ['8+ years shipping products', 'Design systems & accessibility', 'Open-source maintainer', 'Mentors junior engineers'],
    imageUrl: IMG.studio,
  }),

  demo('skills', 'demo-skills', {
    groups: [
      { id: 'g1', label: 'Frontend', items: [
        { name: 'TypeScript', level: 'expert' }, { name: 'Angular', level: 'expert' },
        { name: 'React', level: 'advanced' }, { name: 'Tailwind CSS', level: 'expert' },
      ] },
      { id: 'g2', label: 'Backend', items: [
        { name: 'Node.js', level: 'expert' }, { name: 'PostgreSQL', level: 'advanced' },
        { name: 'MongoDB', level: 'advanced' }, { name: 'Redis', level: 'intermediate' },
      ] },
      { id: 'g3', label: 'Platform', items: [
        { name: 'AWS', level: 'advanced' }, { name: 'Docker', level: 'advanced' },
        { name: 'CI/CD', level: 'advanced' },
      ] },
    ],
  }),

  demo('experience', 'demo-experience', {
    items: [
      { id: 'e1', role: 'Staff Product Engineer', company: 'Northwind', location: 'Remote',
        startDate: 'Jan 2022', endDate: '', current: true,
        bullets: [
          'Led the rebuild of the rendering pipeline, cutting first contentful paint by 42%',
          'Shipped real-time collaboration used by 2M+ people each week',
          'Grew the design-system team from two engineers to six',
        ] },
      { id: 'e2', role: 'Senior Engineer', company: 'Lumen Pay', location: 'Bengaluru',
        startDate: 'Jun 2019', endDate: 'Dec 2021', current: false,
        bullets: [
          'Built the internal tooling platform adopted by 30+ product teams',
          'Reduced p99 API latency by 35% through targeted caching',
        ] },
      { id: 'e3', role: 'Frontend Developer', company: 'Independent', location: '',
        startDate: 'Jul 2017', endDate: 'May 2019', current: false,
        bullets: ['Delivered 12 client projects across fintech, health and commerce'] },
    ],
  }),

  demo('projects', 'demo-projects', {
    items: [
      { title: 'Atlas Analytics', role: 'Lead engineer', year: '2024',
        description: 'A real-time analytics surface for a payments platform, streaming 50k events a second into a dashboard that still renders in under a second on a mid-range phone.',
        outcome: 'Cut median time-to-insight from 4 minutes to 20 seconds',
        imageUrl: IMG.work1, url: 'https://example.com', githubUrl: 'https://github.com',
        tags: ['Angular', 'WebSockets', 'D3'], featured: true },
      { title: 'Querylight', role: 'Creator', year: '2023',
        description: 'An open-source devtools extension for inspecting GraphQL traffic in production, now at 8,000+ weekly installs.',
        outcome: '8k weekly active installs, 1.2k GitHub stars',
        imageUrl: IMG.work2, url: 'https://example.com', githubUrl: 'https://github.com',
        tags: ['TypeScript', 'Chrome API'], featured: true },
      { title: 'Northwind Design System', role: 'Design partner', year: '2022',
        description: 'A component library and token pipeline adopted across six product teams, replacing four divergent UI kits.',
        outcome: 'Removed 90% of reported UI inconsistencies',
        imageUrl: IMG.work3, url: 'https://example.com',
        tags: ['Storybook', 'Design tokens'], featured: false },
    ],
  }),

  demo('services', 'demo-services', {
    items: [
      { title: 'Product engineering', priceFrom: 'From ₹1,20,000',
        description: 'End-to-end delivery for a focused scope — I work as an embedded engineer on your team, not a black box.',
        bullets: ['Discovery and scoping', 'Build and ship', 'Handover with documentation'] },
      { title: 'Frontend architecture review', priceFrom: 'From ₹45,000',
        description: 'A structured audit of an existing codebase with a prioritised, costed remediation plan.',
        bullets: ['Performance and bundle analysis', 'Accessibility audit', 'Written report and walkthrough'] },
      { title: 'Design system build', priceFrom: 'On request',
        description: 'Tokens, components and the governance to keep them from drifting apart six months later.',
        bullets: ['Token architecture', 'Component library', 'Contribution guidelines'] },
    ],
  }),

  demo('education', 'demo-education', {
    items: [
      { institution: 'Indian Institute of Technology, Bombay', degree: 'B.Tech', field: 'Computer Science',
        startDate: '2013', endDate: '2017', grade: 'First class with distinction' },
    ],
  }),

  demo('achievements', 'demo-achievements', {
    items: [
      { title: 'Speaker — JSConf India', issuer: 'JSConf', date: '2024',
        description: 'Talk on shipping accessible real-time interfaces without a framework rewrite.' },
      { title: 'Engineering Excellence Award', issuer: 'Northwind', date: '2023',
        description: 'Awarded for the rendering pipeline rebuild.' },
    ],
  }),

  demo('certifications', 'demo-certifications', {
    items: [
      { name: 'AWS Certified Solutions Architect — Associate', issuer: 'Amazon Web Services',
        issueDate: 'Mar 2023', credentialId: 'AWS-ASA-20193', credentialUrl: 'https://example.com/verify' },
      { name: 'Professional Accessibility Core Competencies', issuer: 'IAAP',
        issueDate: 'Sep 2022', credentialId: 'IAAP-CPACC-8841', credentialUrl: 'https://example.com/verify' },
    ],
  }),

  demo('testimonials', 'demo-testimonials', {
    items: [
      { quote: 'Alex is one of the strongest engineers I have worked with — technically sharp, but just as good at bringing the rest of the team along with the decision.',
        author: 'Sarah Chen', role: 'Director of Engineering, Northwind', avatarUrl: IMG.avatar1 },
      { quote: 'Rare combination of deep technical skill and genuine product sense. Every milestone landed ahead of schedule, and the handover was spotless.',
        author: 'Marcus Lee', role: 'Founder, Lumen Pay', avatarUrl: IMG.avatar2 },
    ],
  }),

  demo('resume', 'demo-resume', {
    description: 'A two-page CV covering roles, stack and selected work.',
    fileUrl: 'https://example.com/alex-rivera-cv.pdf',
    buttonLabel: 'Download CV (PDF)',
  }),

  demo('blog', 'demo-blog', {
    items: [
      { title: 'Shipping real-time UI without rewriting your framework', date: 'Nov 2024',
        excerpt: 'Most teams reach for a rewrite when they need live data. Here is the cheaper path, and where it stops working.',
        url: 'https://example.com/post-1', coverUrl: IMG.post },
      { title: 'Design tokens are a contract, not a palette', date: 'Jul 2024',
        excerpt: 'Why token systems drift, and the governance that actually prevents it.',
        url: 'https://example.com/post-2' },
    ],
  }),

  demo('custom', 'demo-custom', {
    layout: 'stats',
    body: '',
    items: [
      { title: '42%', description: 'Faster first paint' },
      { title: '2M+', description: 'Weekly active users' },
      { title: '30+', description: 'Teams onboarded' },
    ],
  }),

  demo('contact', 'demo-contact', {
    intro: 'I take on a small number of projects each quarter. Tell me what you are building and I will come back within two working days.',
    showEmail: true, showPhone: true, showLocation: true, showSocial: true, showForm: true,
    whatsapp: '+91 98765 43210',
    ctaLabel: 'Send enquiry',
  }),
];

export const DEMO_PORTFOLIO: PortfolioData = {
  username: 'alexrivera',
  isPublic: true,
  status: 'published',
  displayName: 'Alex Rivera',
  tagline: 'Product Engineer',
  email: 'hello@alexrivera.dev',
  phone: '+91 98765 43210',
  location: 'Bengaluru, India',
  social: {
    github: 'https://github.com',
    linkedin: 'https://linkedin.com',
    twitter: 'https://twitter.com',
    website: 'https://example.com',
  },
  metaTitle: 'Alex Rivera — Product Engineer',
  sections: DEMO_SECTIONS,
  theme: { ...DEFAULT_THEME },
};

/**
 * The demo portfolio dressed in a given template's own design defaults.
 *
 * Using the template's defaults (rather than one shared accent) is what makes
 * the gallery honest: each card shows the template as its designer intended,
 * which is also exactly what the customer gets when they select it.
 */
export function demoPortfolioForTemplate(templateId: string): PortfolioData {
  const meta = getTemplateMeta(templateId);
  return {
    ...DEMO_PORTFOLIO,
    theme: { ...DEFAULT_THEME, ...meta.defaults, templateId: meta.id },
  };
}

/**
 * Starter content for a brand-new portfolio.
 *
 * Deliberately *structure* rather than prose: the sections a good portfolio
 * needs, each empty and each with a one-line prompt in the editor. Seeding real
 * sentences would mean every new customer starts with someone else's words and
 * has to find and delete them, and any they miss get published as their own.
 */
export const STARTER_SECTION_TYPES: PortfolioSectionType[] = [
  'hero', 'about', 'skills', 'experience', 'projects', 'contact',
];
