import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-watermark-pdf',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="watermark-pdf"
      accept="application/pdf,.pdf"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="The watermark is applied to every page"
      actionLabel="Add watermark"
      downloadLabel="Download PDF"
      [canRun]="!!text().trim()"
      blockedReason="Enter the watermark text to continue"
      [convert]="convert">

      <div toolOptions class="space-y-4">
        <div>
          <label for="wm-text" class="label">Watermark text</label>
          <input id="wm-text" type="text" class="input" placeholder="e.g. CONFIDENTIAL"
                 [ngModel]="text()" (ngModelChange)="text.set($event)" maxlength="40" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label for="wm-size" class="label">Font size</label>
            <input id="wm-size" type="number" class="input" min="12" max="120"
                   [ngModel]="fontSize()" (ngModelChange)="fontSize.set($event)" />
          </div>

          <div>
            <label for="wm-opacity" class="label">Opacity · {{ (opacity() * 100).toFixed(0) }}%</label>
            <input id="wm-opacity" type="range" min="0.05" max="1" step="0.05"
                   class="w-full h-2 mt-3 rounded-full appearance-none bg-slate-200 dark:bg-slate-700 accent-primary-600 cursor-pointer"
                   [ngModel]="opacity()" (ngModelChange)="opacity.set(+$event)" />
          </div>

          <div>
            <label for="wm-color" class="label">Colour</label>
            <div class="flex items-center gap-2">
              <input id="wm-color" type="color" aria-label="Watermark colour"
                     class="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border-strong bg-transparent p-1"
                     [ngModel]="color()" (ngModelChange)="color.set($event)" />
              <input type="text" class="input font-mono text-xs uppercase" aria-label="Watermark colour hex value"
                     [ngModel]="color()" (ngModelChange)="color.set($event)" />
            </div>
          </div>
        </div>
      </div>
    </app-converter-tool>
  `,
})
export class WatermarkPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly text = signal('CONFIDENTIAL');
  readonly fontSize = signal(60);
  readonly opacity = signal(0.3);
  readonly color = signal('#FF0000');

  readonly convert: ConvertFn = files =>
    this.converter.watermarkPdf(files[0], {
      text: this.text().trim(),
      fontSize: String(this.fontSize()),
      opacity: String(this.opacity()),
      color: this.color(),
    });
}
