import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { ToolShellComponent } from '../../shared/components/tool-shell/tool-shell.component';
import { ToolResultComponent } from '../../shared/components/tool-result/tool-result.component';
import { FileUploadComponent } from '../../shared/components/file-upload/file-upload.component';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ConverterService } from '../../core/services/converter.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConversionResult } from '../../core/models/conversion.model';

@Component({
  selector: 'app-compare-pdfs',
  standalone: true,
  imports: [ToolShellComponent, ToolResultComponent, FileUploadComponent, ProgressBarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolId="compare-pdfs" width="4xl">
      <div class="card p-5 sm:p-7">
        @if (!result()) {
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <p class="label flex items-center gap-1.5">
                <span class="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-200 dark:bg-slate-700 text-[11px] font-bold text-content-secondary">1</span>
                Original document
              </p>
              <app-file-upload
                accept="application/pdf,.pdf" [maxSizeMB]="50"
                label="Drop the original PDF"
                sublabel="This is the baseline for the diff"
                (filesSelected)="fileA.set($event.length ? $event[0] : null)" />
            </div>

            <div>
              <p class="label flex items-center gap-1.5">
                <span class="inline-flex h-5 w-5 items-center justify-center rounded-md bg-slate-200 dark:bg-slate-700 text-[11px] font-bold text-content-secondary">2</span>
                Revised document
              </p>
              <app-file-upload
                accept="application/pdf,.pdf" [maxSizeMB]="50"
                label="Drop the revised PDF"
                sublabel="Changes are measured against this file"
                (filesSelected)="fileB.set($event.length ? $event[0] : null)" />
            </div>
          </div>

          @if (converter.isConverting()) {
            <div class="mt-5">
              <app-progress-bar [value]="converter.uploadProgress()" [label]="converter.progressLabel()" />
            </div>
          } @else {
            <button type="button" (click)="compare()" [disabled]="!ready()" class="btn-primary btn-lg w-full mt-6">
              Compare documents
            </button>
            @if (!ready()) {
              <p class="mt-2 text-center text-xs text-content-muted">Add both PDFs to run the comparison</p>
            }
          }

          @if (error()) {
            <div role="alert" class="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4">
              <app-icon name="alert-circle" [size]="18" class="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
              <div class="min-w-0">
                <p class="text-sm font-semibold text-red-800 dark:text-red-300">Comparison failed</p>
                <p class="mt-0.5 text-sm text-red-700 dark:text-red-400 break-words">{{ error() }}</p>
              </div>
            </div>
          }
        } @else {
          <app-tool-result [result]="result()!" heading="Comparison report ready"
            downloadLabel="Download report" restartLabel="Compare others" (restart)="reset()" />
        }
      </div>
    </app-tool-shell>
  `,
})
export class ComparePdfsComponent {
  readonly converter = inject(ConverterService);
  private readonly notify = inject(NotificationService);

  readonly fileA = signal<File | null>(null);
  readonly fileB = signal<File | null>(null);
  readonly result = signal<ConversionResult | null>(null);
  readonly error = signal<string | null>(null);

  readonly ready = computed(() => !!this.fileA() && !!this.fileB());

  compare(): void {
    if (!this.ready() || this.converter.isConverting()) return;
    this.error.set(null);
    this.converter.comparePdfs(this.fileA()!, this.fileB()!).subscribe({
      next: r => { this.result.set(r); this.notify.success('Done', 'Your comparison report is ready.'); },
      error: e => {
        const msg = e?.error?.message || 'Please check both files and try again.';
        this.error.set(msg);
        this.notify.error('Comparison failed', msg);
      },
    });
  }

  reset(): void {
    this.fileA.set(null);
    this.fileB.set(null);
    this.result.set(null);
    this.error.set(null);
    this.converter.uploadProgress.set(0);
  }
}
