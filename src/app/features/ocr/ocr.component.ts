import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-ocr',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="ocr"
      accept="application/pdf,.pdf,image/*"
      uploadLabel="Drop a scanned PDF or image here"
      uploadSublabel="PDF, JPG and PNG supported"
      actionLabel="Extract text"
      [downloadLabel]="'Download ' + outputFormat().toUpperCase()"
      [convert]="convert">

      <div toolOptions class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="ocr-lang" class="label">Document language</label>
          <select id="ocr-lang" class="input" [ngModel]="lang()" (ngModelChange)="lang.set($event)">
            <option value="eng">English</option>
            <option value="hin">Hindi</option>
            <option value="spa">Spanish</option>
            <option value="fra">French</option>
            <option value="deu">German</option>
          </select>
          <p class="mt-1.5 text-xs text-content-muted">Picking the right language markedly improves accuracy.</p>
        </div>
        <div>
          <label for="ocr-format" class="label">Output format</label>
          <select id="ocr-format" class="input" [ngModel]="outputFormat()" (ngModelChange)="outputFormat.set($event)">
            <option value="txt">Plain text (.txt)</option>
            <option value="pdf">Searchable PDF</option>
          </select>
        </div>
      </div>
    </app-converter-tool>
  `,
})
export class OcrComponent {
  private readonly converter = inject(ConverterService);

  readonly lang = signal('eng');
  readonly outputFormat = signal('txt');

  readonly convert: ConvertFn = files =>
    this.converter.performOCR(files[0], { lang: this.lang(), outputFormat: this.outputFormat() });
}
