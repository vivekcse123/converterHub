import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-gif-to-pdf',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="gif-to-pdf"
      accept=".gif,image/gif"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your GIF files here or click to browse"
      uploadSublabel="Each animation frame becomes one page of the PDF"
      actionLabel="Convert to PDF"
      downloadLabel="Download PDF"
      [convert]="convert" />
  `,
})
export class GifToPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.gifToPdf(files);
}
