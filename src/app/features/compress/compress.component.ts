import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-compress',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="compress"
      accept="image/*,application/pdf,.pdf,.txt"
      [multiple]="true"
      uploadLabel="Drop the files you want to bundle"
      uploadSublabel="Images, PDFs and text files — add as many as you need"
      actionLabel="Create ZIP archive"
      downloadLabel="Download ZIP"
      [convert]="convert" />
  `,
})
export class CompressComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.createZip(files);
}
