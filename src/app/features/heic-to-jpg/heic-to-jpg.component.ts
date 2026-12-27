import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-heic-to-jpg',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="heic-to-jpg"
      accept=".heic,.heif,image/heic,image/heif"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your HEIC photo here or click to browse"
      uploadSublabel="Apple HEIC and HEIF photos supported"
      actionLabel="Convert to JPG"
      downloadLabel="Download JPG"
      [convert]="convert" />
  `,
})
export class HeicToJpgComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.heicToJpg(files[0]);
}
