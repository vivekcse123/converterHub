import {
  Component, ChangeDetectionStrategy, OnInit, computed, effect, inject, signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BreakpointObserver } from '@angular/cdk/layout';
import { NgComponentOutlet } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { getTemplateMeta } from '../../data/portfolio-templates.data';

import { EditorTopbarComponent } from '../../components/workspace/editor-topbar.component';
import { SectionListComponent } from '../../components/workspace/section-list.component';
import { SectionEditorComponent } from '../../components/workspace/section-editor.component';
import { DesignPanelComponent } from '../../components/workspace/design-panel.component';
import { PortfolioSettingsPanelComponent } from '../../components/workspace/settings-panel.component';
import { LivePreviewComponent } from '../../components/workspace/live-preview.component';
import { OnboardingWizardComponent } from '../../components/workspace/onboarding-wizard.component';
import { PANEL_STYLES } from '../../components/workspace/panel-scroll';
import { templateComponentSignal } from '../../themes/shared/template-loader';

type LeftTab = 'content' | 'settings';
type Drawer = 'content' | 'design' | 'settings';

/**
 * The portfolio workspace.
 *
 * ── Height architecture ────────────────────────────────────────────────────
 *
 * Every pane scrolls independently, and that depends on one unbroken chain of
 * definite heights from the viewport down to each scroll region. The chain is
 * built entirely from flex sizing — no percentage heights anywhere — because
 * `height: 100%` against an auto-height ancestor silently does not resolve,
 * and that is precisely what used to break it: the panel components' hosts
 * were `display: block` with auto height, so `h-full` inside them collapsed to
 * content height and 840px of the section list was unreachable at 1366x768.
 *
 *   .pf-editor-root     100dvh, overflow-hidden   <- owns the viewport
 *   > topbar            shrink-0
 *   > .pf-editor-body   flex-1 min-h-0 flex       <- all remaining height
 *     > aside/main      flex min-h-0 + flex-col   <- definite height
 *       > panel host    flex-1 min-h-0            <- definite height
 *         > scroll      flex-1 min-h-0 overflow-y-auto
 *
 * `min-h-0` appears at every level deliberately: a flex item defaults to
 * `min-height: auto`, which refuses to shrink below its content and defeats
 * every overflow rule below it. Omitting one link is enough to break the whole
 * chain, which is why the contract is documented in `panel-scroll.ts` and the
 * panels share `PANEL_HOST` / `PANEL_SCROLL` rather than each inventing it.
 *
 * ── Responsive bands ───────────────────────────────────────────────────────
 *
 *   >= 1440   three panes, roomy sidebars (340 / 320)
 *   1024-1439 three panes, tightened sidebars (280 / 264), either collapsible
 *   768-1023  preview fills; Content and Design open as side drawers
 *   < 768     preview fills; panels open as bottom sheets
 *
 * Below 1024 the preview is the workspace and the panels are summoned, rather
 * than three panes being crushed into slivers.
 */
@Component({
  selector: 'app-portfolio-editor',
  standalone: true,
  imports: [
    NgComponentOutlet,
    EditorTopbarComponent, SectionListComponent, SectionEditorComponent,
    DesignPanelComponent, PortfolioSettingsPanelComponent, LivePreviewComponent,
    OnboardingWizardComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PANEL_STYLES, `
    /* The editor owns the viewport: the document must never scroll behind it.
       dvh follows mobile browser chrome as it hides and shows; the vh line is
       the fallback for engines without dvh and is intentionally first.

       Only the three-pane workspace may wear this class. A Tailwind utility
       CANNOT loosen it: view encapsulation rewrites the selector to
       .pf-editor-root[_ngcontent-xxx], specificity 0-2-0, which outranks a
       bare utility class at 0-1-0. The onboarding wizard used to sit on this
       class alongside an overflow-y-auto utility for exactly that reason, and
       silently never scrolled, stranding the Continue button below the fold.
       Anything that needs to scroll the page belongs outside this class, not
       beside a utility that loses the cascade. */
    .pf-editor-root {
      height: 100vh;
      height: 100dvh;
      overflow: hidden;
    }
    /* A collapsed sidebar leaves a rail rather than vanishing, so the control
       that brings it back is always on screen. */
    .pf-rail { width: 44px; }

    .pf-drawer-backdrop { animation: pf-fade 140ms ease-out; }
    .pf-drawer-sheet { animation: pf-sheet-up 200ms cubic-bezier(0.2, 0, 0, 1); }
    .pf-drawer-side { animation: pf-slide-in 200ms cubic-bezier(0.2, 0, 0, 1); }
    @keyframes pf-fade { from { opacity: 0; } to { opacity: 1; } }
    @keyframes pf-sheet-up { from { transform: translateY(100%); } to { transform: translateY(0); } }
    @keyframes pf-slide-in { from { transform: translateX(-100%); } to { transform: translateX(0); } }
    @media (prefers-reduced-motion: reduce) {
      .pf-drawer-backdrop, .pf-drawer-sheet, .pf-drawer-side { animation: none; }
    }
  `],
  template: `
    @if (store.loading()) {
      <div class="pf-editor-root grid place-items-center bg-slate-50 dark:bg-slate-950">
        <div class="flex flex-col items-center gap-3">
          <span class="w-9 h-9 border-[3px] border-primary-500 border-t-transparent rounded-full animate-spin"></span>
          <p class="text-[13px] text-slate-500 dark:text-slate-400">Loading your portfolio…</p>
        </div>
      </div>
    } @else if (showOnboarding()) {
      <!-- Deliberately NOT .pf-editor-root: the wizard is an ordinary flow
           document that the page scrolls, not a pane layout that owns the
           viewport. See the note on .pf-editor-root below. -->
      <app-onboarding-wizard [presetTemplate]="presetTemplate()" (done)="onOnboarded()" />
    } @else {
      @if (store.portfolio(); as p) {
      <div class="pf-editor-root flex flex-col bg-slate-50 dark:bg-slate-950">

        <app-editor-topbar
          [previewMode]="previewMode()"
          [publishing]="publishing()"
          (previewToggle)="previewMode.set(!previewMode())"
          (publish)="doPublish()" />

        @if (store.templateLocked()) {
          <div class="shrink-0 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900">
            <p class="text-[12px] text-amber-900 dark:text-amber-200">
              <strong>{{ store.template().name }}</strong> is a Pro template and your plan no longer includes it.
              Your published site is unaffected, but to switch to another premium design,
              <a href="/pricing?upgrade=portfolio-templates" class="font-bold underline">upgrade to Pro</a>.
            </p>
          </div>
        }

        @if (store.saveState() === 'error' && store.lastError()) {
          <div class="shrink-0 px-3 py-2 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900" role="alert">
            <p class="text-[12px] text-red-800 dark:text-red-200">{{ store.lastError() }}</p>
          </div>
        }

        @if (previewMode()) {
          <!-- Full-screen preview: the real site, nothing else -->
          <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll bg-white dark:bg-slate-950">
            <ng-container [ngComponentOutlet]="templateComponent()"
                          [ngComponentOutletInputs]="{ portfolio: p, live: false }" />
          </div>

        } @else if (paneLayout()) {

          <!-- ══ Three panes (>= 1024px) ══ -->
          <div class="flex-1 min-h-0 flex">

            <!-- Left: content -->
            @if (leftOpen()) {
              <aside class="shrink-0 min-h-0 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                     [style.width.px]="sidebarWidth().left"
                     aria-label="Content">
                <div class="shrink-0 flex items-center gap-1 p-1.5 border-b border-slate-200 dark:border-slate-800">
                  <div class="flex-1 flex gap-1" role="tablist" aria-label="Content panels">
                    @for (t of leftTabs; track t.id) {
                      <button type="button" role="tab" [attr.aria-selected]="leftTab() === t.id"
                              (click)="leftTab.set(t.id)"
                              class="flex-1 text-[12px] font-semibold py-2 min-h-[34px] rounded-lg transition-colors
                                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
                              [class]="leftTab() === t.id
                                ? 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'">
                        {{ t.label }}
                      </button>
                    }
                  </div>
                  <button type="button" (click)="leftOpen.set(false)" aria-label="Collapse content panel"
                          class="shrink-0 w-8 h-8 grid place-items-center rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M15 19l-7-7 7-7"/></svg>
                  </button>
                </div>

                @if (leftTab() === 'settings') {
                  <app-portfolio-settings-panel />
                } @else if (store.selectedSectionId()) {
                  <app-section-editor />
                } @else {
                  <app-section-list />
                }
              </aside>
            } @else {
              <div class="pf-rail shrink-0 flex flex-col items-center py-2 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button type="button" (click)="leftOpen.set(true)" aria-label="Expand content panel" title="Content"
                        class="w-8 h-8 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            }

            <!-- Centre: preview -->
            <main class="flex-1 min-h-0 flex flex-col" aria-label="Website preview">
              <app-live-preview [portfolio]="p" />
            </main>

            <!-- Right: design -->
            @if (rightOpen()) {
              <aside class="shrink-0 min-h-0 flex flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
                     [style.width.px]="sidebarWidth().right"
                     aria-label="Design">
                <div class="shrink-0 flex items-start gap-1 px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
                  <div class="flex-1 min-w-0">
                    <h2 class="text-[15px] font-bold text-slate-800 dark:text-slate-100">Design</h2>
                    <p class="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">Changes show in the preview immediately.</p>
                  </div>
                  <button type="button" (click)="rightOpen.set(false)" aria-label="Collapse design panel"
                          class="shrink-0 w-8 h-8 grid place-items-center rounded-lg text-slate-400 dark:text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M9 5l7 7-7 7"/></svg>
                  </button>
                </div>
                <app-design-panel [showHeader]="false" />
              </aside>
            } @else {
              <div class="pf-rail shrink-0 flex flex-col items-center py-2 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <button type="button" (click)="rightOpen.set(true)" aria-label="Expand design panel" title="Design"
                        class="w-8 h-8 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M15 19l-7-7 7-7"/></svg>
                </button>
              </div>
            }
          </div>

        } @else {

          <!-- ══ Preview-first with drawers (< 1024px) ══ -->
          <main class="flex-1 min-h-0 flex flex-col" aria-label="Website preview">
            <app-live-preview [portfolio]="p" />
          </main>

          <nav class="shrink-0 flex border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pb-[env(safe-area-inset-bottom)]"
               aria-label="Editor panels">
            @for (t of drawerTabs; track t.id) {
              <button type="button" (click)="openDrawer(t.id)"
                      [attr.data-pf-open]="t.id"
                      [attr.aria-expanded]="drawer() === t.id"
                      class="flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[54px] transition-colors
                             text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200
                             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
                      [class]="drawer() === t.id ? 'text-primary-600 dark:text-primary-400' : ''">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                     stroke-linecap="round" stroke-linejoin="round" class="w-[18px] h-[18px]" aria-hidden="true">
                  <path [attr.d]="t.icon"/>
                </svg>
                <span class="text-[10.5px] font-semibold">{{ t.label }}</span>
              </button>
            }
          </nav>

          @if (drawer(); as open) {
            <div class="fixed inset-0 z-50 flex items-end md:items-stretch md:justify-start"
                 role="dialog" aria-modal="true" [attr.aria-label]="drawerTitle()">
              <div class="pf-drawer-backdrop absolute inset-0 bg-slate-900/50"
                   (click)="drawer.set(null)" aria-hidden="true"></div>

              <!-- Bottom sheet under md, side drawer from md up. Height is
                   capped so the sheet never exceeds the viewport, and the
                   panel inside it scrolls rather than the page. -->
              <div class="pf-drawer-sheet md:pf-drawer-side relative flex flex-col min-h-0 w-full
                          max-h-[85dvh] rounded-t-2xl
                          md:w-[400px] md:max-w-[85vw] md:h-full md:max-h-none md:rounded-t-none md:rounded-r-2xl
                          bg-white dark:bg-slate-900 shadow-2xl">
                <div class="shrink-0 flex items-center gap-2 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <span class="md:hidden absolute left-1/2 -translate-x-1/2 top-1.5 w-9 h-1 rounded-full bg-slate-200 dark:bg-slate-700" aria-hidden="true"></span>
                  <h2 class="flex-1 text-[14px] font-bold text-slate-800 dark:text-slate-100">{{ drawerTitle() }}</h2>
                  <button type="button" (click)="drawer.set(null)" aria-label="Close panel"
                          class="w-9 h-9 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M6 18L18 6M6 6l12 12"/></svg>
                  </button>
                </div>

                @switch (open) {
                  @case ('content') {
                    @if (store.selectedSectionId()) { <app-section-editor /> } @else { <app-section-list /> }
                  }
                  @case ('design')   { <app-design-panel [showHeader]="false" /> }
                  @case ('settings') { <app-portfolio-settings-panel /> }
                }
              </div>
            </div>
          }
        }
      </div>
      }
    }
  `,
})
export class PortfolioEditorComponent implements OnInit {
  readonly store = inject(PortfolioStoreService);
  private notify = inject(NotificationService);
  private breakpoints = inject(BreakpointObserver);
  private route = inject(ActivatedRoute);

  /**
   * `?template=<id>` carried in from the public gallery or a template preview,
   * so a visitor who already chose a design does not get asked twice.
   * Read once from the snapshot: the editor is not re-entered without a
   * fresh navigation, and an unknown id resolves to a live template.
   */
  readonly presetTemplate = signal<string>(this.route.snapshot.queryParamMap.get('template') ?? '');

  readonly previewMode = signal(false);
  readonly publishing = signal(false);
  readonly leftTab = signal<LeftTab>('content');
  readonly leftOpen = signal(true);
  readonly rightOpen = signal(true);
  readonly drawer = signal<Drawer | null>(null);
  /** Set once onboarding finishes so the wizard doesn't reappear mid-session. */
  private readonly onboarded = signal(false);

  readonly leftTabs: { id: LeftTab; label: string }[] = [
    { id: 'content', label: 'Content' },
    { id: 'settings', label: 'Settings' },
  ];

  readonly drawerTabs: { id: Drawer; label: string; icon: string }[] = [
    { id: 'content',  label: 'Content',  icon: 'M4 6h16M4 12h10M4 18h7' },
    { id: 'design',   label: 'Design',   icon: 'M12 3a9 9 0 000 18c1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 004-4c0-4.4-4-8-9-8zM7.5 12a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4zm4-4a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4zm5 1a1.2 1.2 0 100-2.4 1.2 1.2 0 000 2.4z' },
    { id: 'settings', label: 'Settings', icon: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.9l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.9-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.7 1.7 0 008.9 19a1.7 1.7 0 00-1.9.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.9 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1A1.7 1.7 0 004.6 8.9a1.7 1.7 0 00-.3-1.9l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.9.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.9-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.9V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z' },
  ];

  /** Three panes fit from 1024px; below that the preview becomes the workspace. */
  readonly paneLayout = toSignal(
    this.breakpoints.observe('(min-width: 1024px)').pipe(map(r => r.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 1024px)') }
  );

  /** Roomy sidebars once there is width to spare; tightened on a laptop so the
   *  preview keeps a usable share of the screen. */
  private readonly roomy = toSignal(
    this.breakpoints.observe('(min-width: 1440px)').pipe(map(r => r.matches)),
    { initialValue: this.breakpoints.isMatched('(min-width: 1440px)') }
  );

  readonly sidebarWidth = computed(() =>
    this.roomy() ? { left: 340, right: 320 } : { left: 280, right: 264 });

  readonly drawerTitle = computed(() => {
    switch (this.drawer()) {
      case 'design': return 'Design';
      case 'settings': return 'Settings';
      case 'content': return this.store.selectedSectionId() ? 'Edit section' : 'Content';
      default: return '';
    }
  });

  readonly templateComponent = templateComponentSignal(
    computed(() => this.store.portfolio()?.theme.templateId));

  readonly showOnboarding = computed(() => this.store.isNew() && !this.onboarded());

  constructor() {
    // Selecting a section must bring its form into view. In the pane layout the
    // left pane already shows it, but it may be collapsed; with drawers the
    // content drawer has to be opened or the tap looks like it did nothing.
    effect(() => {
      if (!this.store.selectedSectionId()) return;
      this.leftTab.set('content');
      if (this.paneLayout()) this.leftOpen.set(true);
      else this.drawer.set('content');
    });
  }

  async ngOnInit(): Promise<void> {
    await this.store.load();
  }

  openDrawer(id: Drawer): void {
    // Tapping the active tab closes it, so the preview can be seen without
    // hunting for the close button.
    this.drawer.set(this.drawer() === id ? null : id);
  }

  onOnboarded(): void {
    this.onboarded.set(true);
    this.notify.success('Portfolio created', 'Add your work, then publish when you are ready.');
  }

  async doPublish(): Promise<void> {
    this.publishing.set(true);
    try {
      const result = await this.store.publish();
      if (result.ok) {
        const url = `/p/${this.store.portfolio()?.username}`;
        this.notify.success('Your portfolio is live', `Share it at ${url}`);
      } else {
        this.notify.error('Could not publish', result.message || 'Please try again.');
      }
    } finally {
      this.publishing.set(false);
    }
  }
}
