import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToolShellComponent } from '../../shared/components/tool-shell/tool-shell.component';
import { ToolResultComponent } from '../../shared/components/tool-result/tool-result.component';
import { FileUploadComponent } from '../../shared/components/file-upload/file-upload.component';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ConverterService } from '../../core/services/converter.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConversionResult } from '../../core/models/conversion.model';

@Component({
  selector: 'app-sign-pdf',
  standalone: true,
  imports: [FormsModule, ToolShellComponent, ToolResultComponent, FileUploadComponent, ProgressBarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell toolId="sign-pdf" width="4xl">
      <div class="card p-5 sm:p-7">
        @if (!result()) {
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <p class="label">Document to sign</p>
              <app-file-upload
                accept="application/pdf,.pdf" [maxSizeMB]="50"
                label="Drop your PDF"
                sublabel="The signature is placed on the page you choose"
                (filesSelected)="pdfFile.set($event.length ? $event[0] : null)" />
            </div>
            <div>
              <p class="label">Signature image <span class="font-normal text-content-muted">(optional)</span></p>
              <app-file-upload
                accept="image/png,image/jpeg" [maxSizeMB]="5"
                label="Drop a signature image"
                sublabel="PNG with a transparent background works best"
                (filesSelected)="sigFile.set($event.length ? $event[0] : null)" />
            </div>
          </div>

          @if (pdfFile()) {
            <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="sm:col-span-2">
                <label for="sp-name" class="label">Signer name</label>
                <input id="sp-name" type="text" class="input" placeholder="e.g. Priya Sharma"
                       [ngModel]="signerName()" (ngModelChange)="signerName.set($event)" />
                <p class="mt-1.5 text-xs text-content-muted">Printed beneath the signature as a typed name.</p>
              </div>
              <div>
                <label for="sp-page" class="label">Page number</label>
                <input id="sp-page" type="number" class="input" min="1"
                       [ngModel]="pageNumber()" (ngModelChange)="pageNumber.set($event)" />
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="sp-x" class="label">X offset (pt)</label>
                  <input id="sp-x" type="number" class="input" min="0"
                         [ngModel]="x()" (ngModelChange)="x.set($event)" />
                </div>
                <div>
                  <label for="sp-y" class="label">Y offset (pt)</label>
                  <input id="sp-y" type="number" class="input" min="0"
                         [ngModel]="y()" (ngModelChange)="y.set($event)" />
                </div>
              </div>
              <p class="sm:col-span-2 -mt-1 text-xs text-content-muted">
                Offsets are measured in points from the bottom-left corner of the page (72 pt = 1 inch).
              </p>
            </div>
          }

          @if (converter.isConverting()) {
            <div class="mt-5">
              <app-progress-bar [value]="converter.uploadProgress()" [label]="converter.progressLabel()" />
            </div>
          } @else {
            <button type="button" (click)="sign()" [disabled]="!pdfFile()" class="btn-primary btn-lg w-full mt-6">
              Sign document
            </button>
          }

          @if (error()) {
            <div role="alert" class="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4">
              <app-icon name="alert-circle" [size]="18" class="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
              <div class="min-w-0">
                <p class="text-sm font-semibold text-red-800 dark:text-red-300">Signing failed</p>
                <p class="mt-0.5 text-sm text-red-700 dark:text-red-400 break-words">{{ error() }}</p>
              </div>
            </div>
          }
        } @else {
          <app-tool-result [result]="result()!" heading="Document signed"
            downloadLabel="Download signed PDF" restartLabel="Sign another" (restart)="reset()" />
        }
      </div>
    </app-tool-shell>
  `,
})
export class SignPdfComponent {
  readonly converter = inject(ConverterService);
  private readonly notify = inject(NotificationService);

  readonly pdfFile = signal<File | null>(null);
  readonly sigFile = signal<File | null>(null);
  readonly result = signal<ConversionResult | null>(null);
  readonly error = signal<string | null>(null);

  readonly signerName = signal('');
  readonly pageNumber = signal(1);
  readonly x = signal(50);
  readonly y = signal(50);

  sign(): void {
    if (!this.pdfFile() || this.converter.isConverting()) return;
    this.error.set(null);
    this.converter.signPdf(this.pdfFile()!, this.sigFile(), {
      signerName: this.signerName(),
      pageNumber: String(this.pageNumber()),
      x: String(this.x()),
      y: String(this.y()),
    }).subscribe({
      next: r => { this.result.set(r); this.notify.success('Signed', 'Your document is ready to download.'); },
      error: e => {
        const msg = e?.error?.message || 'Please try again.';
        this.error.set(msg);
        this.notify.error('Signing failed', msg);
      },
    });
  }

  reset(): void {
    this.pdfFile.set(null);
    this.sigFile.set(null);
    this.result.set(null);
    this.error.set(null);
    this.converter.uploadProgress.set(0);
  }
}
