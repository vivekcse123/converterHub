import { Directive, ElementRef, effect, inject, input } from '@angular/core';
import { PortfolioTheme } from '../../models/portfolio.model';
import { TokenMap, resolveTokens } from './design-tokens';

/**
 * Writes the resolved design tokens onto the host element as CSS custom
 * properties, so every descendant in a template can use `var(--pf-*)`.
 *
 * Written imperatively on purpose: Angular strips custom properties from
 * `[attr.style]` during sanitization, and `[style.--x]` binding support is
 * inconsistent across the versions this app has run on. `setProperty` is
 * unambiguous and lets us remove stale keys when the theme changes shape.
 */
@Directive({
  selector: '[appThemeTokens]',
  standalone: true,
})
export class ThemeTokensDirective {
  readonly appThemeTokens = input.required<PortfolioTheme>();

  private readonly el = inject(ElementRef<HTMLElement>);
  private applied: string[] = [];

  constructor() {
    effect(() => {
      const tokens: TokenMap = resolveTokens(this.appThemeTokens());
      const style = this.el.nativeElement.style;
      // Drop tokens that no longer exist before writing the new set, otherwise
      // a value from a previous theme can linger and be inherited.
      for (const key of this.applied) {
        if (!(key in tokens)) style.removeProperty(key);
      }
      for (const [key, value] of Object.entries(tokens)) {
        style.setProperty(key, value);
      }
      this.applied = Object.keys(tokens);
    });
  }
}
