import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-svg-to-pdf',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="svg-to-pdf"
      accept=".svg,image/svg+xml"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your SVG file here or click to browse"
      uploadSublabel="Vector paths stay sharp at any print size"
      actionLabel="Convert to PDF"
      downloadLabel="Download PDF"
      [convert]="convert" />
  `,
})
export class SvgToPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.svgToPdf(files[0]);
}
