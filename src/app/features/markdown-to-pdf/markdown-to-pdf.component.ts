import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-markdown-to-pdf',
  standalone: true,
  imports: [ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="markdown-to-pdf"
      accept=".md,.markdown,.txt,text/markdown"
      [multiple]="false"
      [maxSizeMB]="50"
      uploadLabel="Drop your Markdown file here or click to browse"
      uploadSublabel=".md, .markdown and .txt supported"
      actionLabel="Convert to PDF"
      downloadLabel="Download PDF"
      [convert]="convert" />
  `,
})
export class MarkdownToPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly convert: ConvertFn = files => this.converter.markdownToPdf(files[0]);
}
