import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ConverterService } from '../../core/services/converter.service';

interface RedactRegion { page: number; x: number; y: number; width: number; height: number; }

const newRegion = (): RedactRegion => ({ page: 1, x: 50, y: 50, width: 200, height: 30 });

@Component({
  selector: 'app-redact-pdf',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="redact-pdf"
      accept="application/pdf,.pdf"
      width="4xl"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Redacted areas are permanently removed, not just hidden"
      actionLabel="Redact PDF"
      downloadLabel="Download redacted PDF"
      [canRun]="regions().length > 0"
      blockedReason="Add at least one region to redact"
      privacyNote="Redaction is applied server-side; the uploaded file is deleted within 2 hours."
      [convert]="convert">

      <div toolOptions>
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="label mb-0.5">Redaction areas</p>
            <p class="text-xs text-content-muted">
              Measured in points from the bottom-left of the page (72 pt = 1 inch).
            </p>
          </div>
          <button type="button" (click)="addRegion()" class="btn-secondary btn-sm shrink-0">
            <app-icon name="plus" [size]="15" />
            Add area
          </button>
        </div>

        <div class="mt-3 space-y-2.5">
          @for (r of regions(); track $index) {
            <div class="rounded-xl border border-border-strong bg-slate-50 dark:bg-slate-800/60 p-3">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-semibold text-content-secondary">Area {{ $index + 1 }}</span>
                @if (regions().length > 1) {
                  <button type="button" (click)="removeRegion($index)"
                          [attr.aria-label]="'Remove area ' + ($index + 1)"
                          class="rounded-lg p-1 text-content-muted hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/30 transition-colors">
                    <app-icon name="trash-2" [size]="15" />
                  </button>
                }
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <label class="block">
                  <span class="block text-[11px] font-medium text-content-muted mb-1">Page</span>
                  <input type="number" min="1" class="input !py-1.5 text-sm"
                         [ngModel]="r.page" (ngModelChange)="patch($index, 'page', $event)" />
                </label>
                <label class="block">
                  <span class="block text-[11px] font-medium text-content-muted mb-1">X</span>
                  <input type="number" min="0" class="input !py-1.5 text-sm"
                         [ngModel]="r.x" (ngModelChange)="patch($index, 'x', $event)" />
                </label>
                <label class="block">
                  <span class="block text-[11px] font-medium text-content-muted mb-1">Y</span>
                  <input type="number" min="0" class="input !py-1.5 text-sm"
                         [ngModel]="r.y" (ngModelChange)="patch($index, 'y', $event)" />
                </label>
                <label class="block">
                  <span class="block text-[11px] font-medium text-content-muted mb-1">Width</span>
                  <input type="number" min="1" class="input !py-1.5 text-sm"
                         [ngModel]="r.width" (ngModelChange)="patch($index, 'width', $event)" />
                </label>
                <label class="block">
                  <span class="block text-[11px] font-medium text-content-muted mb-1">Height</span>
                  <input type="number" min="1" class="input !py-1.5 text-sm"
                         [ngModel]="r.height" (ngModelChange)="patch($index, 'height', $event)" />
                </label>
              </div>
            </div>
          }
        </div>
      </div>
    </app-converter-tool>
  `,
})
export class RedactPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly regions = signal<RedactRegion[]>([newRegion()]);

  addRegion(): void {
    this.regions.update(rs => [...rs, newRegion()]);
  }

  removeRegion(i: number): void {
    this.regions.update(rs => rs.filter((_, idx) => idx !== i));
  }

  patch(i: number, key: keyof RedactRegion, value: unknown): void {
    const n = Number(value);
    this.regions.update(rs => rs.map((r, idx) => (idx === i ? { ...r, [key]: Number.isFinite(n) ? n : r[key] } : r)));
  }

  readonly convert: ConvertFn = files =>
    this.converter.redactPdf(files[0], { regions: JSON.stringify(this.regions()) });
}
