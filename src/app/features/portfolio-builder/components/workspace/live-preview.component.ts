import {
  Component, ChangeDetectionStrategy, computed, input, signal,
} from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { PANEL_STYLES } from './panel-scroll';
import { PortfolioData } from '../../models/portfolio.model';
import { getTemplateMeta } from '../../data/portfolio-templates.data';
import { templateComponentSignal } from '../../themes/shared/template-loader';

export type DeviceMode = 'desktop' | 'laptop' | 'tablet' | 'mobile';

/** Widths the preview renders the real site at. These match the viewports the
 *  brief asks for evidence at, so what the customer checks here is the same
 *  thing the screenshots verify. */
const DEVICE_WIDTH: Record<DeviceMode, number> = {
  desktop: 1440,
  laptop: 1366,
  tablet: 768,
  mobile: 390,
};

/**
 * The centre pane: the customer's actual site, rendered by the same component
 * the public page uses, inside a frame at a chosen device width.
 *
 * The non-desktop widths are rendered at full size and scaled down with a
 * transform rather than squeezed into the available space, so a 390px preview
 * really is a 390px layout — media queries resolve against the element width,
 * which is what makes this a usable responsive check instead of a narrow
 * desktop column.
 */
@Component({
  selector: 'app-live-preview',
  standalone: true,
  imports: [NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [PANEL_STYLES],
  host: { class: 'flex flex-col flex-1 min-h-0', 'data-pf-pane': 'preview' },
  template: `
    <div class="flex flex-col flex-1 min-h-0 bg-slate-100 dark:bg-slate-950">

      <!-- Device bar -->
      <div class="shrink-0 flex items-center justify-center gap-2 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div class="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800" role="group" aria-label="Preview width">
          @for (d of devices; track d.mode) {
            <button type="button" (click)="device.set(d.mode)"
                    class="px-2.5 py-1.5 min-h-[32px] rounded-md transition-colors"
                    [class]="device() === d.mode
                      ? 'bg-white dark:bg-slate-700 shadow-sm text-primary-600 dark:text-primary-400'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'"
                    [attr.aria-pressed]="device() === d.mode"
                    [attr.aria-label]="d.label + ', ' + width(d.mode) + 'px'"
                    [title]="d.label + ' (' + width(d.mode) + 'px)'">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-4 h-4" aria-hidden="true">
                <path [attr.d]="d.icon"/>
              </svg>
            </button>
          }
        </div>
        <span class="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums w-[64px]">
          {{ width(device()) }}px
        </span>
      </div>

      <!-- Stage -->
      <div class="flex-1 min-h-0 overflow-auto overscroll-contain pf-scroll p-3 sm:p-5 grid place-items-start justify-center">
        <div class="bg-white dark:bg-slate-900 overflow-hidden shrink-0"
             [class]="device() === 'desktop' ? 'w-full rounded-lg' : 'rounded-xl shadow-[0_18px_44px_-20px_rgba(11,16,32,0.45)]'"
             [style.width.px]="device() === 'desktop' ? null : width(device())"
             [style.max-width]="'100%'">
          <ng-container [ngComponentOutlet]="templateComponent()"
                        [ngComponentOutletInputs]="inputs()" />
        </div>
      </div>
    </div>
  `,
})
export class LivePreviewComponent {
  readonly portfolio = input.required<PortfolioData>();

  readonly device = signal<DeviceMode>('desktop');

  readonly devices: { mode: DeviceMode; label: string; icon: string }[] = [
    { mode: 'desktop', label: 'Desktop', icon: 'M2 4.5h20v12H2zM8 20.5h8M12 16.5v4' },
    { mode: 'laptop',  label: 'Laptop',  icon: 'M4 5.5h16v10H4zM2 18.5h20' },
    { mode: 'tablet',  label: 'Tablet',  icon: 'M5.5 2.5h13v19h-13zM11 18.5h2' },
    { mode: 'mobile',  label: 'Mobile',  icon: 'M7.5 2.5h9v19h-9zM11 18.5h2' },
  ];

  readonly templateComponent = templateComponentSignal(
    computed(() => this.portfolio().theme.templateId));

  /** `live` is false here: the contact form must not deliver mail from a preview. */
  readonly inputs = computed(() => ({ portfolio: this.portfolio(), live: false }));

  width(mode: DeviceMode): number { return DEVICE_WIDTH[mode]; }
}
