import { Component, ChangeDetectionStrategy, computed, inject, input } from '@angular/core';
import { PANEL_STYLES, PanelScrollMemoryDirective } from './panel-scroll';
import { PortfolioStoreService } from '../../services/portfolio-store.service';
import { FontId, PortfolioTheme } from '../../models/portfolio.model';
import { FONT_LABELS, PALETTE_PRESETS, onAccent, resolveBackground } from '../../themes/shared/design-tokens';
import { PfSelectComponent } from '../fields/fields';

/**
 * Appearance controls.
 *
 * The brief asked for "professionally curated presets rather than hundreds of
 * confusing settings", so colour leads with eight palettes and only then offers
 * the two custom colour inputs underneath. Everything here writes to the theme
 * tokens, which all five templates read, so no control is a silent no-op on
 * some templates — which is what the old `modeSupport: 'light-only'` escape
 * hatch was papering over.
 */
@Component({
  selector: 'app-design-panel',
  standalone: true,
  imports: [PfSelectComponent, PanelScrollMemoryDirective,],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col flex-1 min-h-0', 'data-pf-pane': 'design' },
  template: `
    @if (theme(); as t) {
      <div class="flex flex-col flex-1 min-h-0">
        @if (showHeader()) {
          <div class="shrink-0 px-3.5 py-3 border-b border-slate-200 dark:border-slate-800">
            <h2 class="text-[15px] font-bold text-slate-800 dark:text-slate-100">Design</h2>
            <p class="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5">
              Changes show in the preview immediately.
            </p>
          </div>
        }

        <div class="flex-1 min-h-0 overflow-y-auto overscroll-contain pf-scroll p-3.5 grid gap-5 content-start" pfScrollMemory="design-panel">

          <!-- ── Palette ── -->
          <section>
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Colour palette</h3>
            <div class="grid grid-cols-4 gap-1.5">
              @for (p of palettes; track p.id) {
                <button type="button" (click)="applyPalette(p.id)"
                        class="group relative rounded-lg overflow-hidden border-2 transition-colors aspect-[4/3]"
                        [class]="t.paletteId === p.id
                          ? 'border-primary-500'
                          : 'border-transparent hover:border-slate-300 dark:hover:border-slate-600'"
                        [attr.aria-pressed]="t.paletteId === p.id"
                        [attr.aria-label]="p.name + ' palette'"
                        [title]="p.name">
                  <span class="absolute inset-0" [style.background]="p.background || (p.mode === 'dark' ? '#0b1220' : '#ffffff')"></span>
                  <span class="absolute inset-x-0 bottom-0 h-1/2 flex">
                    <span class="flex-1" [style.background]="p.accent"></span>
                    <span class="flex-1" [style.background]="p.secondary"></span>
                  </span>
                  @if (t.paletteId === p.id) {
                    <span class="absolute top-1 left-1 w-3.5 h-3.5 rounded-full grid place-items-center"
                          [style.background]="p.accent" [style.color]="contrastOn(p.accent)" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" class="w-2 h-2"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
                    </span>
                  }
                </button>
              }
            </div>
            <p class="mt-2 text-[11.5px] text-slate-500 dark:text-slate-400">
              {{ paletteLabel() }}
            </p>
          </section>

          <!-- ── Custom colours ── -->
          <details class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <summary class="px-3 py-2.5 text-[12px] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors">
              Custom colours
            </summary>
            <div class="p-3 grid gap-3 border-t border-slate-200 dark:border-slate-800">
              <label class="flex items-center justify-between gap-3">
                <span class="text-[12px] font-semibold text-slate-700 dark:text-slate-200">Accent</span>
                <input type="color" class="pf-swatch" [value]="t.accentColor"
                       aria-label="Accent colour"
                       (input)="setColor('accentColor', $event)">
              </label>
              <label class="flex items-center justify-between gap-3">
                <span class="text-[12px] font-semibold text-slate-700 dark:text-slate-200">Secondary</span>
                <input type="color" class="pf-swatch" [value]="t.secondaryColor || t.accentColor"
                       aria-label="Secondary colour"
                       (input)="setColor('secondaryColor', $event)">
              </label>
              <label class="flex items-center justify-between gap-3">
                <span class="text-[12px] font-semibold text-slate-700 dark:text-slate-200">
                  Page background <em class="not-italic font-normal text-slate-500 dark:text-slate-400">({{ t.mode }})</em>
                </span>
                <input type="color" class="pf-swatch" [value]="backgroundValue()"
                       [attr.aria-label]="'Page background colour for ' + t.mode + ' mode'"
                       (input)="setBackground($event)">
              </label>
              @if (hasCustomBackground()) {
                <button type="button" (click)="clearBackground()"
                        class="justify-self-start text-[11.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                  Reset to template default
                </button>
              }
              <p class="text-[11.5px] text-slate-500 dark:text-slate-400">
                Text, borders and cards are derived from your background, so they stay readable
                whichever colour you choose.
              </p>
            </div>
          </details>

          <!-- ── Appearance ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Appearance</h3>
            <div class="grid grid-cols-2 gap-1.5">
              @for (m of modes; track m.value) {
                <button type="button" (click)="store.updateTheme({ mode: m.value })"
                        class="flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-lg text-[12.5px] font-semibold border transition-colors"
                        [class]="t.mode === m.value
                          ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'"
                        [attr.aria-pressed]="t.mode === m.value">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="w-3.5 h-3.5" aria-hidden="true">
                    <path [attr.d]="m.icon"/>
                  </svg>
                  {{ m.label }}
                </button>
              }
            </div>
          </section>

          <!-- ── Typography ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Typography</h3>
            <pf-select label="Heading font" [value]="t.headingFont || t.fontFamily" [options]="fontOptions"
                       (valueChange)="store.updateTheme({ headingFont: $any($event) })" />
            <pf-select label="Body font" [value]="t.fontFamily" [options]="fontOptions"
                       (valueChange)="store.updateTheme({ fontFamily: $any($event) })" />
            <pf-select label="Text size" [value]="t.typeScale" [options]="scaleOptions"
                       hint="Scales headings and body together, clamped so it stays readable on a phone."
                       (valueChange)="store.updateTheme({ typeScale: $any($event) })" />
          </section>

          <!-- ── Layout ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Layout</h3>
            <pf-select label="Content width" [value]="t.layoutWidth" [options]="widthOptions"
                       (valueChange)="store.updateTheme({ layoutWidth: $any($event) })" />
            <pf-select label="Section spacing" [value]="t.sectionSpacing" [options]="spacingOptions"
                       (valueChange)="store.updateTheme({ sectionSpacing: $any($event) })" />
            <pf-select label="Corner style" [value]="t.radius" [options]="radiusOptions"
                       (valueChange)="store.updateTheme({ radius: $any($event) })" />
            <pf-select label="Button style" [value]="t.buttonStyle" [options]="buttonOptions"
                       (valueChange)="store.updateTheme({ buttonStyle: $any($event) })" />
          </section>

          <!-- ── Structure ── -->
          <section class="grid gap-3">
            <h3 class="pf-h text-slate-500 dark:text-slate-400">Header &amp; hero</h3>
            <pf-select label="Navigation style" [value]="t.navStyle" [options]="navOptions"
                       (valueChange)="store.updateTheme({ navStyle: $any($event) })" />
            <pf-select label="Hero layout" [value]="t.heroLayout" [options]="heroOptions"
                       (valueChange)="store.updateTheme({ heroLayout: $any($event) })" />
            <pf-select label="Footer" [value]="t.footerStyle" [options]="footerOptions"
                       (valueChange)="store.updateTheme({ footerStyle: $any($event) })" />
          </section>

          <!-- ── Reset ── -->
          <section class="pt-1">
            <button type="button" (click)="resetToTemplate()"
                    class="w-full text-[12px] font-semibold px-3 py-2.5 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
              Reset design to {{ store.template().name }} defaults
            </button>
            <p class="mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              Your content is never affected.
            </p>
          </section>
        </div>
      </div>
    }
  `,
  styles: [PANEL_STYLES, `
    .pf-h {
      font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em;
      margin-bottom: 10px;
    }
    .pf-swatch {
      width: 44px; height: 30px; padding: 0; border-radius: 8px; cursor: pointer;
      border: 1px solid rgba(100, 116, 139, .4); background: transparent;
    }
    .pf-swatch::-webkit-color-swatch-wrapper { padding: 2px; }
    .pf-swatch::-webkit-color-swatch { border: none; border-radius: 6px; }
  `],
})
export class DesignPanelComponent {
  /**
   * False when the host supplies the header itself — the editor's sidebar puts
   * the collapse control beside the title, so the panel must not draw a second
   * one. The header is deliberately outside the scroll region either way.
   */
  readonly showHeader = input(true);

  readonly store = inject(PortfolioStoreService);

  readonly palettes = PALETTE_PRESETS;
  readonly theme = computed(() => this.store.portfolio()?.theme ?? null);

  readonly modes = [
    { value: 'light' as const, label: 'Light', icon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7l1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2l-1.4-1.4M16 12a4 4 0 11-8 0 4 4 0 018 0z' },
    { value: 'dark' as const, label: 'Dark', icon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z' },
  ];

  readonly fontOptions = (Object.keys(FONT_LABELS) as FontId[])
    .map(id => ({ value: id, label: FONT_LABELS[id] }));

  readonly scaleOptions = [
    { value: 'compact', label: 'Compact' }, { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' },
  ];
  readonly widthOptions = [
    { value: 'narrow', label: 'Narrow — 880px' }, { value: 'wide', label: 'Wide — 1140px' },
  ];
  readonly spacingOptions = [
    { value: 'compact', label: 'Compact' }, { value: 'default', label: 'Balanced' }, { value: 'roomy', label: 'Roomy' },
  ];
  readonly radiusOptions = [
    { value: 'sharp', label: 'Sharp — no rounding' }, { value: 'rounded', label: 'Rounded' }, { value: 'pill', label: 'Soft — heavily rounded' },
  ];
  readonly buttonOptions = [
    { value: 'solid', label: 'Solid' }, { value: 'outline', label: 'Outline' }, { value: 'soft', label: 'Soft tint' },
  ];
  readonly navOptions = [
    { value: 'minimal', label: 'Minimal — hairline' }, { value: 'solid', label: 'Solid bar' },
    { value: 'centered', label: 'Centred wordmark' }, { value: 'hidden', label: 'No navigation' },
  ];
  readonly heroOptions = [
    { value: 'split', label: 'Split — photo beside text' },
    { value: 'centered', label: 'Centred' },
    { value: 'stacked', label: 'Stacked — text only' },
  ];
  readonly footerOptions = [
    { value: 'minimal', label: 'Minimal' }, { value: 'detailed', label: 'Detailed — links & contact' },
    { value: 'cta', label: 'Call to action' },
  ];

  readonly paletteLabel = computed(() => {
    const id = this.theme()?.paletteId;
    const match = PALETTE_PRESETS.find(p => p.id === id);
    return match ? `${match.name} palette` : 'Custom colours';
  });

  /** `<input type="color">` rejects an empty value, so an unset background
   *  falls back to the mode's own page colour for the swatch only. */
  readonly backgroundValue = computed(() => {
    const t = this.theme();
    return t ? resolveBackground(t) : '#ffffff';
  });

  /** Only the slot for the mode on screen counts — the other mode keeping a
   *  custom colour must not make this mode look overridden. */
  readonly hasCustomBackground = computed(() => {
    const t = this.theme();
    if (!t) return false;
    return !!(t.mode === 'dark' ? t.backgroundDark : t.backgroundLight);
  });

  /** Writes to the slot for the current appearance mode, so switching Light/
   *  Dark swaps the background rather than carrying a contradictory one over. */
  setBackground(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const dark = this.theme()?.mode === 'dark';
    this.store.updateTheme({ [dark ? 'backgroundDark' : 'backgroundLight']: value, paletteId: 'custom' });
  }

  clearBackground(): void {
    const dark = this.theme()?.mode === 'dark';
    this.store.updateTheme({ [dark ? 'backgroundDark' : 'backgroundLight']: '' });
  }

  contrastOn(hex: string): string { return onAccent(hex); }

  applyPalette(id: string): void {
    const palette = PALETTE_PRESETS.find(p => p.id === id);
    if (!palette) return;
    // A palette carries its own appearance mode, and its background belongs
    // to that mode's slot — not to whichever mode happens to be active.
    this.store.updateTheme({
      paletteId: palette.id,
      accentColor: palette.accent,
      secondaryColor: palette.secondary,
      mode: palette.mode,
      ...(palette.mode === 'dark'
        ? { backgroundDark: palette.background ?? '' }
        : { backgroundLight: palette.background ?? '' }),
    });
  }

  /** Any hand-picked colour means the active palette no longer describes the
   *  theme, so the preset selection is cleared rather than left lying. */
  setColor(key: keyof PortfolioTheme, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.store.updateTheme({ [key]: value, paletteId: 'custom' } as Partial<PortfolioTheme>);
  }

  resetToTemplate(): void {
    this.store.updateTheme({ ...this.store.template().defaults });
  }
}
