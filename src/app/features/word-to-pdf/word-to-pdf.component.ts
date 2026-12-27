import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-word-to-pdf',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="word-to-pdf"
      accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your Word document here or click to browse"
      uploadSublabel=".doc and .docx supported"
      actionLabel="Convert to PDF"
      downloadLabel="Download PDF"
      [convert]="convert" />
  `,
})
export class WordToPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.wordToPdf(files[0]);
}
