import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-pdf-to-pdfa',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-pdfa"
      accept="application/pdf,.pdf"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Produces an archival PDF/A file for long-term storage"
      actionLabel="Convert to PDF/A"
      downloadLabel="Download PDF/A"
      [convert]="convert" />
  `,
})
export class PdfToPdfaComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.pdfToPdfa(files[0]);
}
