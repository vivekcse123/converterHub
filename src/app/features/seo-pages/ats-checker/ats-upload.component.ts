import { Component, ChangeDetectionStrategy, signal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../shared/components/icon/icon.component';

const ACCEPTED_EXT = ['.pdf', '.docx', '.txt'];

@Component({
  selector: 'app-ats-upload',
  standalone: true,
  host: { class: 'block' },
  imports: [FormsModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="p-5 sm:p-6 space-y-4">
      <!-- Upload affordance. Interaction accents use the site's primary brand
           colour; emerald stays reserved for score semantics in the report, so
           green means "good result" rather than "clickable". -->
      <div class="relative">
        <label
          class="flex flex-col items-center justify-center gap-2.5 w-full min-h-[9rem] rounded-2xl border-2 border-dashed cursor-pointer p-5 transition-all duration-200"
          [class]="isDragging()
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40'
            : 'border-slate-300 dark:border-slate-600 bg-slate-50/60 dark:bg-slate-800/40 hover:border-primary-400 hover:bg-primary-50/50 dark:hover:bg-primary-950/20'"
          (dragover)="$event.preventDefault(); isDragging.set(true)"
          (dragleave)="isDragging.set(false)"
          (drop)="onDrop($event)">

          <span class="flex h-11 w-11 items-center justify-center rounded-xl bg-white dark:bg-slate-900 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
            [class.scale-105]="isDragging()">
            <app-icon [name]="selectedFile() ? 'file-check' : 'upload'" [size]="20"
              [class]="selectedFile() ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary-600 dark:text-primary-400'" />
          </span>

          <span class="text-center px-2">
            @if (selectedFile()) {
              <span class="block text-sm font-semibold text-content-primary truncate max-w-[18rem]">{{ selectedFile()!.name }}</span>
              <span class="mt-0.5 block text-xs text-emerald-600 dark:text-emerald-400">Ready to analyse</span>
            } @else {
              <span class="block text-sm font-semibold text-content-primary">
                {{ isDragging() ? 'Drop to upload' : 'Drop your resume here or browse' }}
              </span>
              <span class="mt-0.5 block text-xs text-content-secondary">PDF, DOCX or TXT</span>
            }
          </span>

          <input type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                 class="sr-only" (change)="onFileSelect($event)">
        </label>

        @if (fileError()) {
          <p role="alert" class="mt-2 flex items-start gap-1.5 text-xs text-red-600 dark:text-red-400">
            <app-icon name="alert-circle" [size]="14" class="mt-px shrink-0" />
            {{ fileError() }}
          </p>
        }
      </div>

      <div class="flex items-center gap-3">
        <div class="flex-1 h-px bg-border-strong"></div>
        <span class="text-xs font-medium text-content-muted">or paste the text</span>
        <div class="flex-1 h-px bg-border-strong"></div>
      </div>

      <div>
        <label for="ats-paste" class="sr-only">Paste your resume text</label>
        <textarea
          id="ats-paste"
          [(ngModel)]="pastedText"
          (ngModelChange)="onTextInput()"
          rows="7"
          placeholder="Paste your resume text here…&#10;&#10;Name, email, phone, summary, work experience, education, skills"
          class="input resize-y font-mono text-sm leading-relaxed placeholder:font-sans"></textarea>
      </div>

      <button type="button" [disabled]="!canSubmit()" (click)="submit()" class="btn-primary btn-lg w-full">
        <app-icon name="sparkles" [size]="18" />
        Analyse my resume
      </button>

      <p class="flex items-center justify-center gap-1.5 text-[11px] text-content-muted">
        <app-icon name="shield-check" [size]="13" />
        Real AI analysis, a few seconds. No sign-up required.
      </p>
    </div>
  `,
})
export class AtsUploadComponent {
  fileSubmit = output<File>();
  textSubmit = output<string>();

  readonly isDragging = signal(false);
  readonly selectedFile = signal<File | null>(null);
  readonly fileError = signal('');
  pastedText = '';

  readonly canSubmit = signal(false);

  private updateCanSubmit(): void {
    this.canSubmit.set(!!this.selectedFile() || this.pastedText.trim().length > 30);
  }

  onTextInput(): void {
    if (this.pastedText.trim()) this.selectedFile.set(null);
    this.updateCanSubmit();
  }

  onFileSelect(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.acceptFile(file);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) this.acceptFile(file);
  }

  private acceptFile(file: File): void {
    const ext = '.' + (file.name.split('.').pop()?.toLowerCase() ?? '');
    if (!ACCEPTED_EXT.includes(ext)) {
      this.fileError.set('Please upload a PDF, DOCX, or TXT file.');
      return;
    }
    this.fileError.set('');
    this.pastedText = '';
    this.selectedFile.set(file);
    this.updateCanSubmit();
  }

  submit(): void {
    const file = this.selectedFile();
    if (file) { this.fileSubmit.emit(file); return; }
    if (this.pastedText.trim().length > 30) this.textSubmit.emit(this.pastedText.trim());
  }
}
