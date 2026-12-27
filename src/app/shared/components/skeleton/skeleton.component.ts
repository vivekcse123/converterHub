import { Component, ChangeDetectionStrategy, input } from '@angular/core';

export type SkeletonVariant = 'text' | 'circle' | 'rect';

const VARIANT_RADIUS: Record<SkeletonVariant, string> = {
  text: 'rounded-md',
  circle: 'rounded-full',
  rect: 'rounded-lg',
};

@Component({
  selector: 'app-skeleton',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- One bound class string rather than a static class attribute plus a
         class binding: Angular does merge the two, but the merge order is
         not obvious to a reader, and the radius here intentionally overrides
         the one baked into .skeleton. -->
    <span
      [class]="classes()"
      [style.width]="width()"
      [style.height]="height()"
      aria-hidden="true"
    ></span>
  `,
})
export class SkeletonComponent {
  variant = input<SkeletonVariant>('rect');
  width = input<string>('100%');
  height = input<string>('1rem');

  classes(): string {
    return `skeleton block ${VARIANT_RADIUS[this.variant()]}`;
  }
}
