import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';
import { SeoService } from '../../core/services/seo.service';

@Component({
  selector: 'app-pdf-to-jpg',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="pdf-to-jpg"
      accept="application/pdf,.pdf"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Every page is exported as a separate image"
      [actionLabel]="'Convert to ' + format().toUpperCase()"
      [downloadLabel]="'Download ' + format().toUpperCase()"
      [convert]="convert">

      <div toolOptions class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="jpg-dpi" class="label">Image quality</label>
          <select id="jpg-dpi" class="input" [ngModel]="dpi()" (ngModelChange)="dpi.set($event)">
            <option value="72">72 DPI &middot; Screen</option>
            <option value="150">150 DPI &middot; Standard</option>
            <option value="300">300 DPI &middot; High quality</option>
            <option value="600">600 DPI &middot; Print</option>
          </select>
        </div>
        <div>
          <label for="jpg-format" class="label">Output format</label>
          <select id="jpg-format" class="input" [ngModel]="format()" (ngModelChange)="format.set($event)">
            <option value="jpg">JPG &middot; smallest files</option>
            <option value="png">PNG &middot; lossless</option>
            <option value="webp">WebP &middot; modern</option>
          </select>
        </div>
      </div>
    </app-converter-tool>
  `,
})
export class PdfToJpgComponent implements OnInit {
  private readonly converter = inject(ConverterService);
  private readonly seo = inject(SeoService);

  readonly dpi = signal('300');
  readonly format = signal('jpg');

  ngOnInit(): void {
    this.seo.setPage({
      title: 'PDF to JPG Converter - Free Online Tool | ApnaConverter',
      description: 'Convert PDF pages to high-quality JPG, PNG, or WebP images online for free. Choose DPI quality up to 600. No signup required.',
    });
  }

  readonly convert: ConvertFn = files =>
    this.converter.pdfToJpg(files[0], { dpi: this.dpi(), format: this.format() });
}
