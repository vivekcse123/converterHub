import { Component, ChangeDetectionStrategy, input } from '@angular/core';

export type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'pro' | 'neutral';

const VARIANT_CLASS: Record<BadgeVariant, string> = {
  primary: 'badge-primary',
  success: 'badge-success',
  warning: 'badge-warning',
  danger: 'badge-danger',
  info: 'badge-info',
  pro: 'badge-pro',
  // was hand-rolled slate classes, bypassing the shared .badge-neutral
  // definition (which carries the border and the navy tokens)
  neutral: 'badge-neutral',
};

@Component({
  selector: 'app-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="classes()"><ng-content /></span>
  `,
})
export class BadgeComponent {
  variant = input<BadgeVariant>('neutral');
  size = input<'sm' | 'md'>('md');

  classes(): string {
    return [VARIANT_CLASS[this.variant()], this.size() === 'sm' ? 'text-[10px] px-2 py-0.5' : ''].filter(Boolean).join(' ');
  }
}
