import { Component, ChangeDetectionStrategy, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { IconName } from '../../data/icon-paths.data';

@Component({
  selector: 'app-admin-stat-tile',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- No border or shadow of its own: these tiles are laid out inside a
         hairline-split grid, so twelve nested card borders would read as
         visual noise. The parent draws the rules. -->
    <div class="h-full bg-elevated px-4 py-3.5">
      <p class="flex items-center gap-1.5 text-[0.625rem] font-bold uppercase tracking-[0.07em] text-content-muted">
        @if (icon()) { <app-icon [name]="icon()!" [size]="12" /> }
        {{ label() }}
      </p>
      @if (loading()) {
        <div class="mt-2 h-6 w-16 animate-pulse rounded bg-sunken"></div>
      } @else {
        <p class="mt-1.5 text-[1.375rem] font-bold leading-none text-content-primary numeric">{{ value() }}</p>
        @if (delta() !== null) {
          <p class="mt-1.5 text-[0.6875rem] font-medium"
             [class]="delta()! >= 0 ? 'text-success-fg' : 'text-danger-fg'">
            {{ delta()! >= 0 ? '+' : '' }}{{ delta() }}% {{ deltaLabel() }}
          </p>
        }
      }
    </div>
  `,
})
export class AdminStatTileComponent {
  label = input.required<string>();
  value = input<string | number>('-');
  icon = input<IconName | null>(null);
  loading = input(false);
  delta = input<number | null>(null);
  deltaLabel = input('vs last period');
}
