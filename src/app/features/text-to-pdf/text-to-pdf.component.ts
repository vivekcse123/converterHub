import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToolShellComponent } from '../../shared/components/tool-shell/tool-shell.component';
import { ToolResultComponent } from '../../shared/components/tool-result/tool-result.component';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { ConverterService } from '../../core/services/converter.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConversionResult } from '../../core/models/conversion.model';

@Component({
  selector: 'app-text-to-pdf',
  standalone: true,
  imports: [FormsModule, ToolShellComponent, ToolResultComponent, ProgressBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolId="text-to-pdf" privacyNote="Your text is converted on our server and deleted immediately after download.">
      <div class="card p-5 sm:p-7">
        @if (!result()) {
          <label for="ttp-text" class="label">Your text</label>
          <textarea id="ttp-text" rows="14"
            class="input resize-y font-mono text-sm leading-relaxed"
            placeholder="Paste or type the text you want to turn into a PDF…"
            [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea>

          <div class="mt-2 flex items-center justify-between text-xs text-content-muted">
            <span>{{ charCount() }} characters · {{ wordCount() }} words</span>
            @if (text()) {
              <button type="button" (click)="text.set('')" class="hover:text-red-500 transition-colors">Clear</button>
            }
          </div>

          @if (converter.isConverting()) {
            <div class="mt-5">
              <app-progress-bar [value]="converter.uploadProgress()" [label]="converter.progressLabel()" />
            </div>
          } @else {
            <button type="button" (click)="convert()" [disabled]="!text().trim()" class="btn-primary btn-lg w-full mt-5">
              Create PDF
            </button>
          }
        } @else {
          <app-tool-result [result]="result()!" downloadLabel="Download PDF" restartLabel="New text" (restart)="reset()" />
        }
      </div>
    </app-tool-shell>
  `,
})
export class TextToPdfComponent {
  readonly converter = inject(ConverterService);
  private readonly notify = inject(NotificationService);

  readonly text = signal('');
  readonly result = signal<ConversionResult | null>(null);

  readonly charCount = computed(() => this.text().length);
  readonly wordCount = computed(() => this.text().trim() ? this.text().trim().split(/\s+/).length : 0);

  convert(): void {
    if (!this.text().trim() || this.converter.isConverting()) return;
    this.converter.textToPdf(this.text()).subscribe({
      next: r => { this.result.set(r); this.notify.success('PDF ready', 'Your document is ready to download.'); },
      error: e => this.notify.error('Conversion failed', e?.error?.message || 'Please try again.'),
    });
  }

  reset(): void {
    this.result.set(null);
    this.converter.uploadProgress.set(0);
  }
}
