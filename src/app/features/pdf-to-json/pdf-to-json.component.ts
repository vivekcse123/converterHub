import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-pdf-to-json',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-json"
      accept="application/pdf,.pdf"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Returns page-level text and document metadata"
      actionLabel="Convert to JSON"
      downloadLabel="Download JSON"
      [convert]="convert" />
  `,
})
export class PdfToJsonComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.pdfToJson(files[0]);
}
