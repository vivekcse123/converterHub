import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, map, filter, catchError, throwError, retry, timer } from 'rxjs';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';
import { ConversionResult } from '../models/conversion.model';

interface UploadEvent { progress: number; result?: { data: ConversionResult } }

/** Maximum ms before we show the "still processing" notice */
const STUCK_THRESHOLD_MS = 15_000;

/** Status codes that should NOT be retried (user error, not transient) */
const NO_RETRY_STATUSES = new Set([400, 401, 403, 404, 409, 413, 415]);

@Injectable({ providedIn: 'root' })
export class ConverterService {
  /** Global loading/progress state */
  readonly uploadProgress = signal<number>(0);
  readonly isConverting   = signal<boolean>(false);
  /** Phase label shown in the progress bar */
  readonly progressLabel  = signal<string>('Uploading…');
  /** True when a conversion has been running for > STUCK_THRESHOLD_MS */
  readonly isStuck        = signal<boolean>(false);

  /**
   * Download lifecycle, reported honestly.
   *
   * There is deliberately no "completed" state. The file is handed to the
   * browser's own download manager, and a page cannot observe whether that
   * transfer finished, so claiming completion would be a guess shown as a
   * fact. `started` is the furthest this can truthfully report.
   */
  readonly downloadState = signal<'idle' | 'checking' | 'started' | 'failed'>('idle');
  readonly downloadError = signal<string>('');

  private processingTicker?: ReturnType<typeof setInterval>;
  private stuckTimer?: ReturnType<typeof setTimeout>;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly auth      = inject(AuthService);
  private readonly notify    = inject(NotificationService);

  constructor(private api: ApiService) {}

  /**
   * Hand a finished conversion to the browser.
   *
   * Two things drive the shape of this:
   *
   * 1. The saved filename is decided by the SERVER. `a.download` is ignored on
   *    cross-origin links, and in production the page and the files are on
   *    different hosts, so the name comes from Content-Disposition on a token
   *    the backend signed. Setting `download` here is still worth doing for
   *    the same-origin dev setup, but it is not what makes the name correct.
   *
   * 2. It checks before it navigates. Previously this fired an anchor click
   *    and reported nothing, so an expired token or a file that no longer
   *    existed produced a silent no-op — or worse, replaced the app with a
   *    JSON error page. A HEAD first means a dead link is reported as a dead
   *    link. The async gap is safe because the actual save is triggered by the
   *    server's `Content-Disposition: attachment` on an ordinary same-tab
   *    navigation, which is not gated on a user gesture.
   */
  async downloadResult(res: ConversionResult): Promise<void> {
    if (!this.isBrowser) return;
    // Repeated taps are common on mobile, where the first tap gives no visible
    // feedback until the browser's download UI appears.
    if (this.downloadState() === 'checking') return;

    this.downloadState.set('checking');
    this.downloadError.set('');

    const href = this.signedDownloadHref(res);

    const reachable = await this.probeDownload(href);
    if (!reachable.ok) {
      this.downloadState.set('failed');
      this.downloadError.set(reachable.message);
      if (reachable.expired) this._notifyDownloadExpired();
      else this.notify.error('Download failed', reachable.message);
      return;
    }

    const a = document.createElement('a');
    a.href     = href;
    a.download = res.fileName;
    a.rel      = 'noopener';
    document.body.appendChild(a);
    a.click();
    // Removing the anchor in the same tick can cancel the download in some
    // WebKit builds; let the click settle first.
    setTimeout(() => a.remove(), 1000);
    this.downloadState.set('started');
  }

  /** Reset after the user acknowledges a failure, so Retry is available. */
  resetDownloadState(): void {
    this.downloadState.set('idle');
    this.downloadError.set('');
  }

  private signedDownloadHref(res: ConversionResult): string {
    // The backend signs every download URL with a per-file `dl` token, so
    // guests and signed-in users alike can download with no extra credential.
    // The JWT fallback stays for any URL minted before that change.
    const token = this.auth.token();
    const alreadySigned = /[?&]dl=/.test(res.downloadUrl);
    return alreadySigned || !token
      ? res.downloadUrl
      : `${res.downloadUrl}${res.downloadUrl.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
  }

  /**
   * Is the file still there? A HEAD costs one round trip and no body, and it
   * is the difference between "nothing happened" and a message that says what
   * went wrong. A network error is treated as reachable rather than blocking
   * the download: a false negative here would stop a download that would
   * otherwise have worked.
   */
  private async probeDownload(href: string): Promise<{ ok: boolean; expired: boolean; message: string }> {
    try {
      const resp = await fetch(href, { method: 'HEAD', credentials: 'omit' });
      if (resp.ok) return { ok: true, expired: false, message: '' };
      if (resp.status === 401 || resp.status === 403) {
        return { ok: false, expired: true, message: 'This download link has expired.' };
      }
      if (resp.status === 404) {
        return {
          ok: false, expired: true,
          message: 'This file is no longer on the server. Converted files are kept for a limited time.',
        };
      }
      if (resp.status === 429) {
        return { ok: false, expired: false, message: 'Too many downloads just now. Wait a moment and try again.' };
      }
      return { ok: false, expired: false, message: `The server refused the download (HTTP ${resp.status}).` };
    } catch {
      // Offline, CORS, or a blocked HEAD — do not punish the user for a probe
      // that could not run. Fall through and let the browser try.
      return { ok: true, expired: false, message: '' };
    }
  }

  private _notifyDownloadExpired(): void {
    this.notify.error(
      'Download expired',
      'This file is no longer available. Please convert it again.',
    );
  }

  imageToPdf(files: File[], options: Record<string, string> = {}): Observable<ConversionResult> {
    return this.doUpload('convert/image-to-pdf', files, options, true);
  }

  pdfToWord(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-word', [file], {}, false);
  }

  wordToPdf(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/word-to-pdf', [file], {}, false);
  }

  pdfMerge(files: File[]): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-merge', files, {}, true);
  }

  pdfSplit(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-split', [file], {}, false);
  }

  pdfCompress(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-compress', [file], {}, false);
  }

  imageResize(file: File, opts: Record<string, string>): Observable<ConversionResult> {
    return this.doUpload('convert/image-resize', [file], opts, false);
  }

  imageCompress(file: File, opts: Record<string, string>): Observable<ConversionResult> {
    return this.doUpload('convert/image-compress', [file], opts, false);
  }

  imageConvert(file: File, format: string): Observable<ConversionResult> {
    return this.doUpload('convert/image-convert', [file], { format }, false);
  }

  textToPdf(text: string): Observable<ConversionResult> {
    this.isConverting.set(true);
    // A new conversion invalidates whatever the last download reported.
    this.resetDownloadState();
    this.uploadProgress.set(20);
    this.progressLabel.set('Processing…');
    this.isStuck.set(false);
    this.stopProcessingTicker();
    this.scheduleStuckTimer();
    this.processingTicker = setInterval(() => {
      const cur = this.uploadProgress();
      if (cur < 90) this.uploadProgress.set(cur + 2);
    }, 100);

    return this.api
      .post<{ data: ConversionResult }>('convert/text-to-pdf', { text })
      .pipe(
        map((r) => {
          this.clearTimers();
          this.isConverting.set(false);
          this.isStuck.set(false);
          this.uploadProgress.set(100);
          this.progressLabel.set('Done!');
          return r.data;
        }),
        catchError((err) => {
          this.clearTimers();
          this.isConverting.set(false);
          this.isStuck.set(false);
          this.uploadProgress.set(0);
          this.progressLabel.set('Uploading…');
          return throwError(() => err);
        })
      );
  }

  createZip(files: File[]): Observable<ConversionResult> {
    return this.doUpload('convert/create-zip', files, {}, true);
  }

  // ── Advanced PDF ──────────────────────────────────────────────

  pdfToJpg(file: File, opts: Record<string, string> = {}): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-jpg', [file], opts, false);
  }

  watermarkPdf(file: File, opts: Record<string, string>): Observable<ConversionResult> {
    return this.doUpload('convert/watermark-pdf', [file], opts, false);
  }

  redactPdf(file: File, opts: Record<string, string>): Observable<ConversionResult> {
    return this.doUpload('convert/redact-pdf', [file], opts, false);
  }

  signPdf(file: File, signatureFile: File | null, opts: Record<string, string>): Observable<ConversionResult> {
    const fd = new FormData();
    fd.append('file', file);
    if (signatureFile) fd.append('signatureImage', signatureFile);
    Object.entries(opts).forEach(([k, v]) => fd.append(k, v));
    return this.doUploadFd('convert/sign-pdf', fd);
  }

  addPageNumbers(file: File, opts: Record<string, string> = {}): Observable<ConversionResult> {
    return this.doUpload('convert/add-page-numbers', [file], opts, false);
  }

  pdfToPdfa(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-pdfa', [file], {}, false);
  }

  comparePdfs(file1: File, file2: File): Observable<ConversionResult> {
    const fd = new FormData();
    fd.append('files', file1);
    fd.append('files', file2);
    return this.doUploadFd('convert/compare-pdfs', fd);
  }

  performOCR(file: File, opts: Record<string, string> = {}): Observable<ConversionResult> {
    return this.doUpload('convert/ocr', [file], opts, false);
  }

  // ── Extended Converters ───────────────────────────────────────

  pdfToTxt(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-txt', [file], {}, false);
  }

  pdfToMarkdown(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-markdown', [file], {}, false);
  }

  pdfToJson(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-json', [file], {}, false);
  }

  pdfToXml(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-xml', [file], {}, false);
  }

  pdfToCsv(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-csv', [file], {}, false);
  }

  pdfToEpub(file: File, opts: Record<string, string> = {}): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-epub', [file], opts, false);
  }

  pdfToPptx(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-pptx', [file], {}, false);
  }

  pdfToExcel(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/pdf-to-excel', [file], {}, false);
  }

  heicToJpg(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/heic-to-jpg', [file], {}, false);
  }

  gifToPdf(files: File[]): Observable<ConversionResult> {
    // Single file: the backend expands one GIF's animation frames into pages,
    // so it reads the `file` field (multer .single). Sending `files` made
    // multer reject the upload outright with "Unexpected field".
    return this.doUpload('convert/gif-to-pdf', files, {}, false);
  }

  markdownToPdf(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/markdown-to-pdf', [file], {}, false);
  }

  csvToPdf(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/csv-to-pdf', [file], {}, false);
  }

  htmlToPdf(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/html-to-pdf', [file], {}, false);
  }

  svgToPdf(file: File): Observable<ConversionResult> {
    return this.doUpload('convert/svg-to-pdf', [file], {}, false);
  }

  // ── New PDF Security / Organisation ──────────────────────────────────────────

  unlockPdf(file: File, password = ''): Observable<ConversionResult> {
    return this.doUpload('convert/unlock-pdf', [file], { password }, false);
  }

  protectPdf(file: File, userPassword: string, ownerPassword?: string): Observable<ConversionResult> {
    const opts: Record<string, string> = { userPassword };
    if (ownerPassword) opts['ownerPassword'] = ownerPassword;
    return this.doUpload('convert/protect-pdf', [file], opts, false);
  }

  organizePdf(file: File, pageOrder: number[]): Observable<ConversionResult> {
    return this.doUpload('convert/organize-pdf', [file], { pageOrder: JSON.stringify(pageOrder) }, false);
  }

  /** Generic upload helper with progress tracking. */
  private doUpload(
    endpoint: string,
    files: File[],
    extras: Record<string, string>,
    multiple: boolean
  ): Observable<ConversionResult> {
    const fd = new FormData();
    const fieldName = multiple ? 'files' : 'file';
    files.forEach((f) => fd.append(fieldName, f));
    Object.entries(extras).forEach(([k, v]) => fd.append(k, v));
    return this.doUploadFd(endpoint, fd);
  }

  /**
   * Upload FormData with:
   * - Animated progress feedback (upload + processing phases)
   * - Automatic retry on transient errors (network, 429, 500-503) up to 3 times
   * - Stuck-state detection after STUCK_THRESHOLD_MS with user-facing label
   */
  private doUploadFd(endpoint: string, fd: FormData): Observable<ConversionResult> {
    this.isConverting.set(true);
    // A new conversion invalidates whatever the last download reported.
    this.resetDownloadState();
    this.uploadProgress.set(0);
    this.progressLabel.set('Uploading…');
    this.isStuck.set(false);
    this.stopProcessingTicker();
    this.scheduleStuckTimer();

    let fakeProgress = 0;
    this.processingTicker = setInterval(() => {
      fakeProgress += 1;
      if (fakeProgress <= 30) {
        this.uploadProgress.set(fakeProgress);
        this.progressLabel.set('Uploading…');
      } else if (fakeProgress <= 88) {
        this.uploadProgress.set(fakeProgress);
        this.progressLabel.set('Processing…');
      }
      // Hold at 88 until the response arrives — 89/90 reserved so the user
      // notices it hasn't jumped straight to 100 (fake completion).
    }, 150);

    return this.api.uploadWithProgress<{ data: ConversionResult }>(endpoint, fd).pipe(
      map((event: UploadEvent) => {
        if (event.result) {
          this.clearTimers();
          this.uploadProgress.set(100);
          this.progressLabel.set('Done!');
          this.isConverting.set(false);
          this.isStuck.set(false);
          return event.result.data;
        }
        return null as unknown as ConversionResult;
      }),
      filter((v): v is ConversionResult => v !== null),
      // Retry transient server/network errors with exponential backoff
      retry({
        count: 3,
        delay: (err, retryCount) => {
          const status: number = (err as any)?.status ?? 0;
          // Don't retry deterministic client errors
          if (NO_RETRY_STATUSES.has(status)) {
            return throwError(() => err);
          }
          const delayMs = Math.min(1_000 * Math.pow(2, retryCount - 1), 8_000);
          // Reset progress and show retry label
          fakeProgress = 0;
          this.uploadProgress.set(5);
          this.progressLabel.set(`Retrying… (attempt ${retryCount + 1}/3)`);
          this.isStuck.set(false);
          this.rescheduleStuckTimer();
          return timer(delayMs);
        },
      }),
      catchError((err) => {
        this.clearTimers();
        this.isConverting.set(false);
        this.isStuck.set(false);
        this.uploadProgress.set(0);
        this.progressLabel.set('Uploading…');
        return throwError(() => err);
      })
    );
  }

  /** Show "still processing" notice after STUCK_THRESHOLD_MS of no response. */
  private scheduleStuckTimer(): void {
    if (!this.isBrowser) return;
    this.stuckTimer = setTimeout(() => {
      if (this.isConverting()) {
        this.isStuck.set(true);
        this.progressLabel.set('Still processing - please wait…');
      }
    }, STUCK_THRESHOLD_MS);
  }

  private rescheduleStuckTimer(): void {
    if (this.stuckTimer) clearTimeout(this.stuckTimer);
    this.scheduleStuckTimer();
  }

  private stopProcessingTicker(): void {
    if (this.processingTicker) {
      clearInterval(this.processingTicker);
      this.processingTicker = undefined;
    }
  }

  private clearTimers(): void {
    this.stopProcessingTicker();
    if (this.stuckTimer) {
      clearTimeout(this.stuckTimer);
      this.stuckTimer = undefined;
    }
  }
}
