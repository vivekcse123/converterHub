import { Component, ChangeDetectionStrategy, computed, inject, input, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ToolShellComponent } from '../tool-shell/tool-shell.component';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';
import { IconComponent } from '../icon/icon.component';
import { ConverterService } from '../../../core/services/converter.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConversionResult } from '../../../core/models/conversion.model';

/** Produces the conversion request for the selected file(s). */
export type ConvertFn = (files: File[]) => Observable<ConversionResult>;

/**
 * Complete upload → convert → download flow for the many tools that share it.
 *
 * Previously each of these pages reimplemented the same five states with its
 * own markup, which is where most of the visual drift (and the missing
 * drag-and-drop, size limits and error states) came from. Pages now supply
 * only their `ConverterService` call; everything else is shared.
 */
@Component({
  selector: 'app-converter-tool',
  standalone: true,
  imports: [ToolShellComponent, FileUploadComponent, ProgressBarComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tool-shell [toolId]="toolId()" [width]="width()" [privacyNote]="privacyNote() || defaultPrivacyNote">
      <!-- Progress rail: shows where the user is in the flow. Previously the
           page gave no indication of what happens after choosing a file. -->
      <ol class="mb-5 grid grid-cols-3 gap-px overflow-hidden rounded-[var(--radius-lg)]
                 border border-border bg-border" aria-label="Conversion progress">
        @for (s of steps; track s.n) {
          <li class="flex items-center gap-2.5 px-3 py-3 transition-colors"
            [class]="stepClass(s.n)"
            [attr.aria-current]="currentStep() === s.n ? 'step' : null">
            <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[0.625rem] font-bold"
              [class]="badgeClass(s.n)">
              @if (currentStep() > s.n) {
                <app-icon name="check" [size]="13" />
              } @else {
                {{ s.n }}
              }
            </span>
            <span class="min-w-0 truncate text-[0.75rem] font-semibold sm:text-[0.8125rem]">{{ s.label }}</span>
          </li>
        }
      </ol>

      <div class="card p-5 sm:p-7">
        @if (!result()) {
          <app-file-upload
            [accept]="accept()"
            [multiple]="multiple()"
            [maxSizeMB]="maxSizeMB()"
            [label]="uploadLabel()"
            [sublabel]="uploadSublabel()"
            (filesSelected)="onFiles($event)" />

          @if (files().length) {
            <div class="mt-6 empty:hidden">
              <ng-content select="[toolOptions]" />
            </div>
          }

          @if (files().length && !converter.isConverting()) {
            <button type="button" (click)="run()" [disabled]="!canRun()" class="btn-primary btn-lg w-full mt-5">
              {{ actionLabel() }}
            </button>
            @if (!canRun() && blockedReason()) {
              <p class="mt-2 text-center text-xs text-content-muted">{{ blockedReason() }}</p>
            }
          }

          @if (converter.isConverting()) {
            <div class="mt-5">
              <app-progress-bar [value]="converter.uploadProgress()" [label]="converter.progressLabel()" />
            </div>
          }

          @if (error()) {
            <div role="alert" class="mt-5 flex items-start gap-2.5 rounded-[var(--radius-lg)] border border-danger-200 bg-danger-50 p-4 dark:border-danger-800/60 dark:bg-danger-950/30">
              <app-icon name="alert-circle" [size]="18" class="mt-0.5 shrink-0 text-danger-fg" />
              <div class="min-w-0">
                <p class="text-[0.875rem] font-semibold text-danger-700 dark:text-danger-300">Conversion failed</p>
                <p class="mt-0.5 break-words text-[0.875rem] text-danger-700 dark:text-danger-300">{{ error() }}</p>
              </div>
            </div>
          }
        } @else {
          <!-- Success -->
          <div class="text-center py-2">
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-[var(--radius-xl)] border border-success-200 bg-success-50 text-success-fg dark:border-success-800/60 dark:bg-success-950/40">
              <app-icon name="check-circle" [size]="28" />
            </div>
            <h2 class="heading-2 mt-4">Your file is ready</h2>
            <p class="mt-1.5 break-all text-[0.875rem] text-content-secondary">
              {{ result()!.fileName }}
              @if (result()!.size) { <span class="text-content-muted">· {{ formatSize(result()!.size) }}</span> }
            </p>
            <div class="mt-5 flex flex-col sm:flex-row gap-2.5 justify-center">
              <button type="button" (click)="converter.downloadResult(result()!)"
                      [disabled]="dlChecking()"
                      class="btn-primary min-h-[44px]">
                @if (dlChecking()) {
                  <span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true"></span>
                } @else {
                  <app-icon name="download" [size]="17" />
                }
                {{ dlChecking() ? 'Preparing…' : dlFailed() ? 'Try again' : downloadLabel() }}
              </button>
              <button type="button" (click)="reset()" class="btn-secondary min-h-[44px]">
                <app-icon name="refresh" [size]="17" />
                Convert another
              </button>
            </div>

            <!-- Says what actually happened. Clicking Download used to give no
                 feedback at all when the link had expired or the file was gone. -->
            @if (dlFailed()) {
              <p class="mt-3 text-[0.8125rem] text-danger-600 dark:text-danger-400" role="alert">
                {{ converter.downloadError() }}
              </p>
            } @else if (dlStarted()) {
              <p class="mt-3 text-[0.8125rem] text-content-muted" role="status">
                Download started. Check your browser downloads.
              </p>
            }
          </div>
        }
      </div>
    </app-tool-shell>
  `,
})
export class ConverterToolComponent {
  toolId = input.required<string>();
  convert = input.required<ConvertFn>();

  accept = input<string>('*/*');
  multiple = input<boolean>(false);
  maxSizeMB = input<number>(50);
  width = input<string>('3xl');
  uploadLabel = input<string>('Drop your file here or click to browse');
  uploadSublabel = input<string>('');
  actionLabel = input<string>('Convert');
  /** Gates the action button for tools with required options. */
  canRun = input<boolean>(true);
  /** Shown under a disabled action button to explain why. */
  blockedReason = input<string>('');
  /** Overrides the shell's default privacy line. */
  privacyNote = input<string>('');

  /** Mirrors `ToolShellComponent`'s own default so an empty input falls back to it. */
  readonly defaultPrivacyNote = 'Files are processed securely and auto-deleted within 2 hours.';
  downloadLabel = input<string>('Download');

  readonly converter = inject(ConverterService);

  readonly dlChecking = computed(() => this.converter.downloadState() === 'checking');
  readonly dlFailed   = computed(() => this.converter.downloadState() === 'failed');
  readonly dlStarted  = computed(() => this.converter.downloadState() === 'started');
  private readonly notify = inject(NotificationService);

  readonly steps = [
    { n: 1, label: 'Choose file' },
    { n: 2, label: 'Convert' },
    { n: 3, label: 'Download' },
  ] as const;

  readonly files = signal<File[]>([]);
  readonly result = signal<ConversionResult | null>(null);
  readonly error = signal<string | null>(null);

  onFiles(files: File[]): void {
    this.files.set(files);
    this.result.set(null);
    this.error.set(null);
  }

  run(): void {
    const files = this.files();
    if (!files.length || this.converter.isConverting()) return;
    this.error.set(null);
    this.convert()(files).subscribe({
      next: r => {
        this.result.set(r);
        this.notify.success('Done', 'Your file is ready to download.');
      },
      error: e => {
        const msg = e?.error?.message || e?.message || 'Something went wrong. Please try again.';
        this.error.set(msg);
        this.notify.error('Conversion failed', msg);
      },
    });
  }

  reset(): void {
    this.files.set([]);
    this.result.set(null);
    this.error.set(null);
    this.converter.uploadProgress.set(0);
    this.converter.resetDownloadState();
  }

  /** 1 = awaiting a file, 2 = file chosen / converting, 3 = result ready. */
  currentStep(): number {
    if (this.result()) return 3;
    return this.files().length ? 2 : 1;
  }

  /** The rail is now one bordered surface split by hairlines, so each step
   *  supplies only its fill + ink — the border comes from the container. */
  stepClass(n: number): string {
    const cur = this.currentStep();
    if (cur === n) return 'bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300';
    if (cur > n)   return 'bg-success-50 text-success-700 dark:bg-success-950/40 dark:text-success-300';
    return 'bg-elevated text-content-muted';
  }

  badgeClass(n: number): string {
    const cur = this.currentStep();
    if (cur === n) return 'bg-primary-600 text-white';
    if (cur > n) return 'bg-success-600 text-white';
    return 'bg-sunken text-content-muted';
  }

  formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
}
