import {
  Component, ChangeDetectionStrategy, ElementRef, ViewChild,
  inject, input, output, signal,
} from '@angular/core';
import { lastValueFrom } from 'rxjs';
import { ApiService } from '../../../../core/services/api.service';
import { resolveMediaUrl } from '../../models/portfolio.model';

/**
 * The form primitives the CMS panels are built from.
 *
 * Kept in one file because they are a single vocabulary — label, hint, control,
 * counter — and consistency across them matters more than one-component-per-file.
 * Each is still independently importable.
 *
 * Styled with the app's Tailwind utilities (not scoped CSS) so they inherit
 * dark mode and the remapped colour ramps for free. Checkboxes and switches use
 * the shared `.checkbox` / `.switch` primitives from styles.css rather than
 * being restyled here.
 *
 * Muted text uses `text-slate-500 dark:text-slate-400`. The inverse pairing
 * that appears elsewhere in the app fails WCAG 1.4.3 in both themes.
 */

const CTL =
  'w-full text-[13px] px-2.5 py-2 min-h-[36px] rounded-lg bg-white dark:bg-slate-950 ' +
  'text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 ' +
  'placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none ' +
  'focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/25 transition-colors';

const LBL = 'block text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5';
const HINT = 'block mt-1.5 text-[11.5px] text-slate-500 dark:text-slate-400';
const ICON_BTN =
  'w-[30px] h-[30px] grid place-items-center rounded-md shrink-0 text-slate-500 dark:text-slate-400 ' +
  'hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 ' +
  'disabled:opacity-30 disabled:pointer-events-none transition-colors';
const ICON_DANGER =
  'w-[30px] h-[30px] grid place-items-center rounded-md shrink-0 text-slate-500 dark:text-slate-400 ' +
  'hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 dark:hover:text-red-400 transition-colors';

// ─── Text ───────────────────────────────────────────────────────────────────

@Component({
  selector: 'pf-text',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="block">
      <span [class]="LBL">{{ label() }}@if (required()) {<span class="text-red-600 dark:text-red-400 ml-0.5" aria-hidden="true">*</span>}</span>
      <input [class]="CTL" [type]="type()" [value]="value() || ''"
             [attr.placeholder]="placeholder() || null"
             [attr.maxlength]="maxlength() || null"
             [attr.inputmode]="inputmode() || null"
             [attr.aria-required]="required() ? 'true' : null"
             (input)="emit($event)">
      @if (hint()) { <span [class]="HINT">{{ hint() }}</span> }
    </label>
  `,
})
export class PfTextComponent {
  readonly label = input('');
  readonly value = input<string | undefined>('');
  readonly placeholder = input('');
  readonly hint = input('');
  readonly type = input<'text' | 'email' | 'url' | 'tel'>('text');
  readonly inputmode = input('');
  readonly maxlength = input<number | null>(null);
  readonly required = input(false);
  readonly valueChange = output<string>();

  readonly CTL = CTL;
  readonly LBL = LBL;
  readonly HINT = HINT;

  emit(event: Event): void {
    this.valueChange.emit((event.target as HTMLInputElement).value);
  }
}

// ─── Textarea ───────────────────────────────────────────────────────────────

@Component({
  selector: 'pf-textarea',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="block">
      <span class="flex items-baseline justify-between gap-2 text-[12px] font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
        <span>{{ label() }}</span>
        @if (maxlength()) {
          <span class="text-[11px] font-medium tabular-nums"
                [class]="length() > maxlength()! ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'">
            {{ length() }}/{{ maxlength() }}
          </span>
        }
      </span>
      <textarea [class]="CTL + ' resize-y'" [rows]="rows()" [value]="value() || ''"
                [attr.placeholder]="placeholder() || null"
                [attr.maxlength]="maxlength() || null"
                (input)="emit($event)"></textarea>
      @if (hint()) { <span [class]="HINT">{{ hint() }}</span> }
    </label>
  `,
})
export class PfTextareaComponent {
  readonly label = input('');
  readonly value = input<string | undefined>('');
  readonly placeholder = input('');
  readonly hint = input('');
  readonly rows = input(4);
  readonly maxlength = input<number | null>(null);
  readonly valueChange = output<string>();

  readonly CTL = CTL;
  readonly HINT = HINT;

  length(): number { return (this.value() || '').length; }

  emit(event: Event): void {
    this.valueChange.emit((event.target as HTMLTextAreaElement).value);
  }
}

// ─── Select ─────────────────────────────────────────────────────────────────

export interface PfOption { value: string; label: string; }

@Component({
  selector: 'pf-select',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="block">
      <span [class]="LBL">{{ label() }}</span>
      <select [class]="CTL" (change)="emit($event)">
        @for (o of options(); track o.value) {
          <option [value]="o.value" [selected]="o.value === value()">{{ o.label }}</option>
        }
      </select>
      @if (hint()) { <span [class]="HINT">{{ hint() }}</span> }
    </label>
  `,
})
export class PfSelectComponent {
  readonly label = input('');
  readonly value = input<string | undefined>('');
  readonly hint = input('');
  readonly options = input<PfOption[]>([]);
  readonly valueChange = output<string>();

  readonly CTL = CTL;
  readonly LBL = LBL;
  readonly HINT = HINT;

  emit(event: Event): void {
    this.valueChange.emit((event.target as HTMLSelectElement).value);
  }
}

// ─── Switch ─────────────────────────────────────────────────────────────────

@Component({
  selector: 'pf-switch',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <label class="switch-field">
      <input type="checkbox" role="switch"
             [class]="size() === 'sm' ? 'switch switch-sm' : 'switch'"
             [checked]="checked()"
             (change)="checkedChange.emit(!checked())">
      <span>
        <span class="block text-[13px] font-medium text-slate-700 dark:text-slate-200">{{ label() }}</span>
        @if (hint()) { <span class="block text-[11.5px] text-slate-500 dark:text-slate-400 mt-px">{{ hint() }}</span> }
      </span>
    </label>
  `,
})
export class PfSwitchComponent {
  readonly label = input('');
  readonly hint = input('');
  readonly checked = input(false);
  readonly size = input<'default' | 'sm'>('default');
  readonly checkedChange = output<boolean>();
}

// ─── Image upload ───────────────────────────────────────────────────────────

const VALID_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE = 8 * 1024 * 1024;

@Component({
  selector: 'pf-image',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div>
      @if (label()) { <span [class]="LBL">{{ label() }}</span> }

      <div class="relative flex items-center gap-3 p-2.5 rounded-xl border border-dashed transition-colors"
           [class]="dragOver()
             ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30'
             : 'border-slate-300 dark:border-slate-700'"
           (dragover)="onDragOver($event)" (dragleave)="dragOver.set(false)" (drop)="onDrop($event)">

        @if (value()) {
          <img [src]="resolveMediaUrl(value())" alt="" width="56" height="56"
               class="w-14 h-14 object-cover shrink-0"
               [class]="shape() === 'circle' ? 'rounded-full' : 'rounded-lg'">
        } @else {
          <div class="w-14 h-14 shrink-0 grid place-items-center bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
               [class]="shape() === 'circle' ? 'rounded-full' : 'rounded-lg'" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="w-5 h-5">
              <rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M3 17l5-4 4 3 3-2 6 5"/>
            </svg>
          </div>
        }

        <div class="flex flex-wrap gap-1.5 min-w-0">
          <button type="button" (click)="fileInputRef.nativeElement.click()"
                  class="text-[11.5px] font-semibold px-3 py-1.5 min-h-[30px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
            {{ value() ? 'Replace' : 'Upload' }}
          </button>
          @if (value()) {
            <button type="button" (click)="valueChange.emit('')"
                    class="text-[11.5px] font-semibold px-3 py-1.5 min-h-[30px] rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-800 transition-colors">
              Remove
            </button>
          }
        </div>

        @if (uploading()) {
          <div class="absolute inset-0 grid place-items-center bg-black/45 rounded-xl" role="status" aria-label="Uploading">
            <span class="w-[18px] h-[18px] border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          </div>
        }
      </div>

      <input #fileInput type="file" accept="image/jpeg,image/png,image/webp" hidden (change)="onPick($event)">
      @if (error()) { <p class="mt-1.5 text-[11.5px] text-red-600 dark:text-red-400" role="alert">{{ error() }}</p> }
      @else if (hint()) { <p [class]="HINT">{{ hint() }}</p> }
    </div>
  `,
})
export class PfImageComponent {
  readonly label = input('');
  readonly value = input<string | undefined>('');
  readonly hint = input('');
  readonly kind = input<'avatar' | 'cover'>('cover');
  readonly shape = input<'square' | 'circle'>('square');
  readonly valueChange = output<string>();

  @ViewChild('fileInput', { static: true }) fileInputRef!: ElementRef<HTMLInputElement>;

  private api = inject(ApiService);

  readonly uploading = signal(false);
  readonly dragOver = signal(false);
  readonly error = signal('');
  readonly resolveMediaUrl = resolveMediaUrl;
  readonly LBL = LBL;
  readonly HINT = HINT;

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragOver.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) void this.upload(file);
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) void this.upload(file);
    // Reset so picking the same file twice still fires a change event.
    input.value = '';
  }

  private async upload(file: File): Promise<void> {
    this.error.set('');
    if (!VALID_TYPES.includes(file.type)) {
      this.error.set('Use a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > MAX_SIZE) {
      this.error.set('That image is over 8MB. Please use a smaller file.');
      return;
    }
    this.uploading.set(true);
    try {
      const form = new FormData();
      form.append('image', file);
      form.append('kind', this.kind());
      const res = await lastValueFrom(
        this.api.uploadWithProgress<{ data: { url: string } }>('portfolio/upload-image', form)
      );
      const url = res.result?.data?.url;
      if (url) this.valueChange.emit(url);
      else this.error.set('Upload finished but returned no image. Please try again.');
    } catch (err: any) {
      this.error.set(err?.error?.message || 'Upload failed. Please try again.');
    } finally {
      this.uploading.set(false);
    }
  }
}

// ─── Repeatable item chrome ─────────────────────────────────────────────────

/**
 * The frame around one entry in a repeatable list (a job, a project, a
 * testimonial): a collapse toggle showing the entry's own title, reorder and
 * delete, with the fields projected inside.
 *
 * Reordering is up/down buttons rather than drag. Drag is reserved for the
 * section list, where it reorders the published page; inside a scrolling form
 * panel, buttons are keyboard-operable for free and don't fight touch scroll.
 */
@Component({
  selector: 'pf-item',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
      <div class="flex items-center gap-1 p-1.5">
        <button type="button" class="flex-1 min-w-0 flex items-center gap-1.5 p-1.5 min-h-[32px] text-left"
                [attr.aria-expanded]="open()" (click)="open.set(!open())">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"
               class="w-[13px] h-[13px] shrink-0 text-slate-500 dark:text-slate-400 transition-transform motion-reduce:transition-none"
               [class.rotate-90]="open()">
            <path d="M9 5l7 7-7 7"/>
          </svg>
          <span class="text-[12.5px] font-semibold text-slate-700 dark:text-slate-200 truncate">
            {{ title() || fallbackTitle() }}
          </span>
        </button>

        <div class="flex gap-0.5 shrink-0">
          <button type="button" [class]="ICON_BTN" aria-label="Move up" [disabled]="first()" (click)="moveUp.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="w-3.5 h-3.5"><path d="M18 15l-6-6-6 6"/></svg>
          </button>
          <button type="button" [class]="ICON_BTN" aria-label="Move down" [disabled]="last()" (click)="moveDown.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="w-3.5 h-3.5"><path d="M6 9l6 6 6-6"/></svg>
          </button>
          <button type="button" [class]="ICON_DANGER" [attr.aria-label]="'Delete ' + (title() || fallbackTitle())"
                  (click)="remove.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-3.5 h-3.5"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13"/></svg>
          </button>
        </div>
      </div>

      @if (open()) {
        <div class="pf-reveal border-t border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
          <div class="p-3 grid gap-3">
            <ng-content />
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    /* Animating grid-template-rows (rather than max-height) reveals the exact
       content height, so a short entry does not animate against a guessed
       maximum and a tall one is never clipped. */
    @keyframes pf-reveal-rows {
      from { grid-template-rows: 0fr; opacity: 0; }
      to   { grid-template-rows: 1fr; opacity: 1; }
    }
    .pf-reveal {
      display: grid;
      grid-template-rows: 1fr;
      animation: pf-reveal-rows 180ms cubic-bezier(0.2, 0, 0, 1);
    }
    .pf-reveal > * { min-height: 0; overflow: hidden; }
    @media (prefers-reduced-motion: reduce) { .pf-reveal { animation: none; } }
  `],
})
export class PfItemComponent {
  readonly title = input('');
  readonly fallbackTitle = input('Untitled');
  readonly first = input(false);
  readonly last = input(false);
  /** Expanded on creation so a freshly added entry is immediately typeable. */
  readonly startOpen = input(false);

  readonly remove = output<void>();
  readonly moveUp = output<void>();
  readonly moveDown = output<void>();

  readonly open = signal(false);
  readonly ICON_BTN = ICON_BTN;
  readonly ICON_DANGER = ICON_DANGER;

  constructor() {
    // Read once on creation: every later toggle belongs to the user, not the input.
    queueMicrotask(() => { if (this.startOpen()) this.open.set(true); });
  }
}

// ─── String list (tags, bullets, highlights) ────────────────────────────────

@Component({
  selector: 'pf-string-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div>
      <span [class]="LBL">{{ label() }}</span>
      @if (items().length) {
        <div class="grid gap-1.5">
          @for (item of items(); track $index) {
            <div class="flex gap-1 items-center">
              <input [class]="CTL" [value]="item" [attr.placeholder]="placeholder() || null"
                     [attr.aria-label]="label() + ' item ' + ($index + 1)"
                     (input)="change($index, $event)">
              <button type="button" [class]="ICON_DANGER" [attr.aria-label]="'Remove item ' + ($index + 1)"
                      (click)="removeAt($index)">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-[13px] h-[13px]"><path d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          }
        </div>
      }
      <button type="button" (click)="add()"
              class="mt-2 inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 min-h-[32px] rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true" class="w-[13px] h-[13px]"><path d="M12 5v14M5 12h14"/></svg>
        {{ addLabel() }}
      </button>
      @if (hint()) { <p [class]="HINT">{{ hint() }}</p> }
    </div>
  `,
})
export class PfStringListComponent {
  readonly label = input('');
  readonly items = input<string[]>([]);
  readonly placeholder = input('');
  readonly hint = input('');
  readonly addLabel = input('Add');
  readonly itemsChange = output<string[]>();

  readonly CTL = CTL;
  readonly LBL = LBL;
  readonly HINT = HINT;
  readonly ICON_DANGER = ICON_DANGER;

  change(index: number, event: Event): void {
    const next = [...this.items()];
    next[index] = (event.target as HTMLInputElement).value;
    this.itemsChange.emit(next);
  }

  removeAt(index: number): void {
    this.itemsChange.emit(this.items().filter((_, i) => i !== index));
  }

  add(): void {
    this.itemsChange.emit([...this.items(), '']);
  }
}

// ─── Add-item button ────────────────────────────────────────────────────────

@Component({
  selector: 'pf-add-button',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <button type="button" (click)="add.emit()"
            class="w-full inline-flex items-center justify-center gap-1.5 text-[12.5px] font-semibold px-3.5 py-2.5 min-h-[40px] rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary-400 hover:text-primary-600 dark:hover:text-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-950/20 transition-colors">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true" class="w-3.5 h-3.5"><path d="M12 5v14M5 12h14"/></svg>
      {{ label() }}
    </button>
  `,
})
export class PfAddButtonComponent {
  readonly label = input('Add item');
  readonly add = output<void>();
}

/** Barrel so a panel can import the whole vocabulary in one entry. */
export const PF_FIELDS = [
  PfTextComponent, PfTextareaComponent, PfSelectComponent, PfSwitchComponent,
  PfImageComponent, PfItemComponent, PfStringListComponent, PfAddButtonComponent,
];

/** Immutable reorder used by every repeatable list in the section editor. */
export function moveInArray<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}
