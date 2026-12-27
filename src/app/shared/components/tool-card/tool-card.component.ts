import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Tool } from '../../../core/models/tool.model';
import { TOOL_ICONS } from '../../data/tool-icons.data';
import { TOOL_CATEGORY_TINT, TOOL_TINT_FALLBACK } from '../../data/tool-category-tint.data';
import type { IconName } from '../../data/icon-paths.data';
import { BadgeComponent } from '../badge/badge.component';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-tool-card',
  standalone: true,
  imports: [RouterLink, BadgeComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex' },
  template: `
    <a [routerLink]="tool.route"
      class="group relative flex h-full flex-col rounded-xl border border-border-strong bg-elevated dark:bg-slate-900 p-5
             transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 dark:hover:border-primary-800
             hover:shadow-card-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2">

      <!-- Row 1: icon + badge. Keeping the badge on the icon's row stops the
           grid going ragged — previously a badge above the title pushed titles
           in badged cards a line lower than their unbadged neighbours. -->
      <div class="flex items-start justify-between gap-3">
        <div [class]="'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ' + tint()"
          aria-hidden="true">
          <app-icon [name]="icon()" [size]="21" />
        </div>
        @if (tool.badge) {
          <app-badge variant="primary" class="shrink-0">{{ tool.badge }}</app-badge>
        }
      </div>

      <h3 class="mt-4 text-[15px] font-semibold text-content-primary group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
        {{ tool.title }}
      </h3>

      <p class="mt-1.5 flex-1 text-sm leading-relaxed text-content-secondary">
        {{ tool.description }}
      </p>

      <!-- Row 3: the conversion this tool performs, pinned to the bottom so
           every card in a row ends on the same line. -->
      <div class="mt-4 flex items-center justify-between gap-2 border-t border-border-strong pt-3">
        <div class="flex min-w-0 items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-content-muted">
          @if (inputFormat()) {
            <span class="truncate">{{ inputFormat() }}</span>
            <app-icon name="arrow-right" [size]="11" class="shrink-0" />
          }
          <span class="shrink-0 text-primary-600 dark:text-primary-400">{{ tool.outputFormat }}</span>
        </div>
        <app-icon name="arrow-right" [size]="15"
          class="shrink-0 text-content-muted transition-all group-hover:translate-x-0.5 group-hover:text-primary-600 dark:group-hover:text-primary-400" />
      </div>

    </a>
  `,
})
export class ToolCardComponent {
  @Input({ required: true }) tool!: Tool;

  icon(): IconName {
    return TOOL_ICONS[this.tool.id] ?? 'file-text';
  }

  /** First accepted extension, shown as the "from" side of the format chip. */
  inputFormat(): string {
    const first = (this.tool.acceptedFormats ?? []).find(f => !f.includes('/'));
    return first ? first.replace(/^\./, '').toUpperCase() : '';
  }

  tint(): string {
    return TOOL_CATEGORY_TINT[this.tool.category] ?? TOOL_TINT_FALLBACK;
  }
}
