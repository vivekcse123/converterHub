import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-organize-pdf',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="organize-pdf"
      accept="application/pdf,.pdf"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Pages you leave out are removed from the result"
      actionLabel="Apply page order"
      downloadLabel="Download PDF"
      [canRun]="parsedPages().length > 0"
      blockedReason="Enter the page order to continue"
      [convert]="convert">

      <div toolOptions>
        <label for="op-order" class="label">Page order</label>
        <input id="op-order" type="text" class="input font-mono"
               placeholder="e.g. 3, 1, 2, 5"
               [ngModel]="pageOrderInput()" (ngModelChange)="pageOrderInput.set($event)" />

        @if (parsedPages().length) {
          <p class="mt-2 text-xs text-content-secondary">
            Result will contain <span class="font-semibold">{{ parsedPages().length }}</span>
            page{{ parsedPages().length === 1 ? '' : 's' }} in this order:
            <span class="font-mono font-semibold text-primary-600 dark:text-primary-400">{{ parsedPages().join(' → ') }}</span>
          </p>
        } @else {
          <p class="mt-2 text-xs text-content-muted">
            List the page numbers you want to keep, separated by commas, in the order you want them.
          </p>
        }
      </div>
    </app-converter-tool>
  `,
})
export class OrganizePdfComponent {
  private readonly converter = inject(ConverterService);

  readonly pageOrderInput = signal('');

  readonly parsedPages = computed<number[]>(() =>
    this.pageOrderInput()
      .split(',')
      .map(s => parseInt(s.trim(), 10))
      .filter(n => !isNaN(n) && n > 0)
  );

  readonly convert: ConvertFn = files => this.converter.organizePdf(files[0], this.parsedPages());
}
