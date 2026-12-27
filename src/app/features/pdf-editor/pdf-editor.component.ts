import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FileUploadComponent } from '../../shared/components/file-upload/file-upload.component';
import { ToolShellComponent } from '../../shared/components/tool-shell/tool-shell.component';
import { ToolResultComponent } from '../../shared/components/tool-result/tool-result.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import type { IconName } from '../../shared/data/icon-paths.data';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { ConverterService } from '../../core/services/converter.service';
import { NotificationService } from '../../core/services/notification.service';
import { ConversionResult } from '../../core/models/conversion.model';

type PdfAction = 'merge' | 'split' | 'compress';

@Component({
  selector: 'app-pdf-editor',
  standalone: true,
  imports: [FormsModule, FileUploadComponent, ProgressBarComponent, ToolShellComponent, ToolResultComponent, IconComponent],
  templateUrl: './pdf-editor.component.html',
})
export class PdfEditorComponent {
  readonly action  = signal<PdfAction>('merge');
  readonly files   = signal<File[]>([]);
  readonly result  = signal<ConversionResult | null>(null);

  readonly actions: { id: PdfAction; label: string; icon: IconName; desc: string }[] = [
    { id: 'merge',    label: 'Merge PDFs',   icon: 'layers',   desc: 'Combine several PDFs into one file.' },
    { id: 'split',    label: 'Split PDF',    icon: 'scissors', desc: 'Separate every page into its own file.' },
    { id: 'compress', label: 'Compress PDF', icon: 'archive',  desc: 'Reduce the file size for sharing.' },
  ];

  /** Merge needs at least two documents; the others need exactly one. */
  readonly canRun = computed(() => this.action() === 'merge' ? this.files().length >= 2 : this.files().length >= 1);

  readonly actionLabel = computed(() => ({
    merge: 'Merge PDFs', split: 'Split PDF', compress: 'Compress PDF',
  }[this.action()]));

  readonly downloadLabel = computed(() => this.action() === 'split' ? 'Download ZIP' : 'Download PDF');

  constructor(public converter: ConverterService, private notify: NotificationService) {}

  setAction(a: PdfAction): void { this.action.set(a); this.files.set([]); this.result.set(null); }

  onFiles(f: File[]): void { this.files.set(f); this.result.set(null); }

  convert(): void {
    const fs = this.files();
    if (!fs.length) return;

    const a = this.action();
    const obs =
      a === 'merge'    ? this.converter.pdfMerge(fs) :
      a === 'split'    ? this.converter.pdfSplit(fs[0]) :
                         this.converter.pdfCompress(fs[0]);

    obs.subscribe({
      next: (r) => { this.result.set(r); this.notify.success('Done!'); },
      error: (e) => this.notify.error('Failed', e.error?.message),
    });
  }

  reset(): void { this.files.set([]); this.result.set(null); this.converter.uploadProgress.set(0); }
}
