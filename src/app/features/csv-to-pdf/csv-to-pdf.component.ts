import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-csv-to-pdf',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="csv-to-pdf"
      accept=".csv,text/csv"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your CSV file here or click to browse"
      uploadSublabel="Rendered as a formatted table"
      actionLabel="Convert to PDF"
      downloadLabel="Download PDF"
      [convert]="convert" />
  `,
})
export class CsvToPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.csvToPdf(files[0]);
}
