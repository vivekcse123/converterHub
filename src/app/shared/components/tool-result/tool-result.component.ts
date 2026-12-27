import { Component, ChangeDetectionStrategy, inject, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';
import { ConverterService } from '../../../core/services/converter.service';
import { ConversionResult } from '../../../core/models/conversion.model';

/**
 * Shared success state for tools that can't use `app-converter-tool` wholesale
 * (multi-file or file-less flows), so every tool reports completion the
 * same way.
 */
@Component({
  selector: 'app-tool-result',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="text-center py-2">
      <div class="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
        <app-icon name="check-circle" [size]="28" />
      </div>
      <h2 class="mt-4 text-lg font-bold text-content-primary">{{ heading() }}</h2>
      <p class="mt-1 text-sm text-content-secondary break-all">
        {{ result().fileName }}
        @if (result().size) { <span class="text-content-muted">· {{ formatSize(result().size) }}</span> }
      </p>
      <div class="mt-5 flex flex-col sm:flex-row gap-2.5 justify-center">
        <button type="button" (click)="converter.downloadResult(result())" class="btn-primary">
          <app-icon name="download" [size]="17" />
          {{ downloadLabel() }}
        </button>
        <button type="button" (click)="restart.emit()" class="btn-secondary">
          <app-icon name="refresh" [size]="17" />
          {{ restartLabel() }}
        </button>
      </div>
    </div>
  `,
})
export class ToolResultComponent {
  result = input.required<ConversionResult>();
  heading = input<string>('Your file is ready');
  downloadLabel = input<string>('Download');
  restartLabel = input<string>('Start over');

  restart = output<void>();

  readonly converter = inject(ConverterService);

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
