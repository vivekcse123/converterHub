import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-pdf-to-word',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-word"
      accept="application/pdf,.pdf"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Output is an editable .docx document"
      actionLabel="Convert to Word"
      downloadLabel="Download DOCX"
      [convert]="convert" />
  `,
})
export class PdfToWordComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.pdfToWord(files[0]);
}
