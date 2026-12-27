import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { IconName } from '../../data/icon-paths.data';

/**
 * Shared "nothing here yet" state — used instead of a blank widget or a fake
 * placeholder whenever a section genuinely has no data (e.g. a fresh
 * account with no conversions yet).
 */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Composition note (2026 redesign): the icon sat on a solid brand tint,
         which made an EMPTY panel the most saturated thing on the dashboard —
         four of them at once read as four alerts. The marker is now a quiet
         dashed well, and the whole state sits on a dashed boundary so it is
         legible as "a container with nothing in it" rather than as content. -->
    <div class="flex flex-col items-center justify-center rounded-[var(--radius-lg)]
                border border-dashed border-border-strong bg-sunken px-4 py-8 text-center">
      <div class="mb-3 flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)]
                  border border-border bg-elevated text-content-muted"
           aria-hidden="true">
        <app-icon [name]="icon()" [size]="18" />
      </div>
      <p class="text-[0.875rem] font-semibold text-content-primary">{{ title() }}</p>
      @if (description()) {
        <p class="mt-1 max-w-xs text-xs leading-relaxed text-content-secondary">{{ description() }}</p>
      }
      <div class="mt-4 empty:hidden">
        <ng-content />
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  icon = input.required<IconName>();
  title = input.required<string>();
  description = input<string>('');
}
