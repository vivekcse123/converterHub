import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-pdf-to-xml',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-xml"
      accept="application/pdf,.pdf"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Produces a well-formed XML document"
      actionLabel="Convert to XML"
      downloadLabel="Download XML"
      [convert]="convert" />
  `,
})
export class PdfToXmlComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.pdfToXml(files[0]);
}
