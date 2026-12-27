import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-pdf-to-pptx',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-pptx"
      accept="application/pdf,.pdf"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Each PDF page becomes one slide"
      actionLabel="Convert to PowerPoint"
      downloadLabel="Download PPTX"
      [convert]="convert" />
  `,
})
export class PdfToPptxComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.pdfToPptx(files[0]);
}
