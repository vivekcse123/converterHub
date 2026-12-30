import {
  Component, ChangeDetectionStrategy, HostListener, computed, input, output, signal,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PortfolioTemplateMeta } from '../../data/portfolio-templates.data';
import { demoPortfolioForTemplate } from '../../data/portfolio-demo-content.data';
import { DeviceMode } from '../workspace/live-preview.component';
import { templateComponentSignal } from '../../themes/shared/template-loader';

const DEVICE_WIDTH: Record<DeviceMode, number> = {
  desktop: 1440, laptop: 1366, tablet: 768, mobile: 390,
};

/**
 * Full-screen template preview: the real template, scrollable, at a chosen
 * device width, with the action to adopt it.
 *
 * Unlike the card thumbnail this is interactive and not `aria-hidden` — a
 * customer evaluating a template needs to scroll it and read it, so it is a
 * genuine page render in a dialog rather than a picture of one.
 */
@Component({
  selector: 'app-template-preview-modal',
  standalone: true,
  imports: [NgComponentOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="fixed inset-0 z-[60] flex flex-col bg-slate-900/70 backdrop-blur-sm"
         role="dialog" aria-modal="true" [attr.aria-label]="template().name + ' preview'">

      <!-- Bar -->
      <div class="shrink-0 flex items-center gap-2 px-3 sm:px-4 h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 min-w-0">
        <button type="button" (click)="close.emit()" aria-label="Close preview"
                class="shrink-0 w-9 h-9 grid place-items-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-4 h-4"><path d="M6 18L18 6M6 6l12 12"/></svg>
        </button>

        <div class="min-w-0 flex-1">
          <p class="text-[13px] font-bold text-slate-800 dark:text-slate-100 truncate">{{ template().name }}</p>
          <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ template().suitedTo }}</p>
        </div>

        <div class="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0" role="group" aria-label="Preview width">
          @for (d of devices; track d.mode) {
            <button type="button" (click)="device.set(d.mode)"
                    class="px-2.5 py-1.5 min-h-[32px] rounded-md transition-colors"
                    [class]="device() === d.mode
                      ? 'bg-white dark:bg-slate-700 shadow-sm text-primary-600 dark:text-primary-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'"
                    [attr.aria-pressed]="device() === d.mode"
                    [attr.aria-label]="d.label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4" aria-hidden="true">
                <path [attr.d]="d.icon"/>
              </svg>
            </button>
          }
        </div>

        @if (locked()) {
          <a routerLink="/pricing" [queryParams]="{ upgrade: 'portfolio-templates' }"
             class="shrink-0 inline-flex items-center gap-1.5 text-[12.5px] font-bold px-3 sm:px-4 py-2 min-h-[38px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white transition-colors">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 118 0v4"/></svg>
            <span class="hidden sm:inline">Unlock with Pro</span><span class="sm:hidden">Pro</span>
          </a>
        } @else {
          <button type="button" (click)="use.emit()"
                  class="shrink-0 inline-flex items-center text-[12.5px] font-bold px-3 sm:px-4 py-2 min-h-[38px] rounded-lg bg-primary-600 hover:bg-primary-700 text-white transition-colors">
            Use this template
          </button>
        }
      </div>

      <!-- Stage -->
      <div class="flex-1 min-h-0 overflow-auto bg-slate-200 dark:bg-slate-950 p-0 sm:p-5 grid justify-center place-items-start">
        <div class="bg-white shrink-0 w-full"
             [class]="device() === 'desktop' ? '' : 'sm:rounded-xl overflow-hidden shadow-2xl'"
             [style.max-width.px]="device() === 'desktop' ? null : width()">
          <ng-container [ngComponentOutlet]="templateComponent()"
                        [ngComponentOutletInputs]="inputs()" />
        </div>
      </div>
    </div>
  `,
})
export class TemplatePreviewModalComponent {
  readonly template = input.required<PortfolioTemplateMeta>();
  readonly templateComponent = templateComponentSignal(computed(() => this.template().id));
  /** True when the viewer can't adopt this template on their current plan. */
  readonly locked = input(false);

  readonly close = output<void>();
  readonly use = output<void>();

  readonly device = signal<DeviceMode>('desktop');

  readonly devices: { mode: DeviceMode; label: string; icon: string }[] = [
    { mode: 'desktop', label: 'Desktop', icon: 'M2 4.5h20v12H2zM8 20.5h8M12 16.5v4' },
    { mode: 'laptop',  label: 'Laptop',  icon: 'M4 5.5h16v10H4zM2 18.5h20' },
    { mode: 'tablet',  label: 'Tablet',  icon: 'M5.5 2.5h13v19h-13zM11 18.5h2' },
    { mode: 'mobile',  label: 'Mobile',  icon: 'M7.5 2.5h9v19h-9zM11 18.5h2' },
  ];

  readonly inputs = computed(() => ({
    portfolio: demoPortfolioForTemplate(this.template().id),
    live: false,
  }));

  width(): number { return DEVICE_WIDTH[this.device()]; }

  @HostListener('document:keydown.escape')
  onEscape(): void { this.close.emit(); }
}
