import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-page-numbers',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="page-numbers"
      accept="application/pdf,.pdf"
      uploadLabel="Drop your PDF here or click to browse"
      uploadSublabel="Numbers are stamped onto every page"
      actionLabel="Add page numbers"
      downloadLabel="Download PDF"
      [convert]="convert">

      <div toolOptions class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="pn-position" class="label">Position</label>
            <select id="pn-position" class="input" [ngModel]="position()" (ngModelChange)="position.set($event)">
              <option value="bottom-center">Bottom centre</option>
              <option value="bottom-right">Bottom right</option>
              <option value="bottom-left">Bottom left</option>
              <option value="top-center">Top centre</option>
              <option value="top-right">Top right</option>
              <option value="top-left">Top left</option>
            </select>
          </div>
          <div>
            <label for="pn-prefix" class="label">Prefix <span class="font-normal text-content-muted">(optional)</span></label>
            <input id="pn-prefix" type="text" class="input" placeholder="e.g. Page "
                   [ngModel]="prefix()" (ngModelChange)="prefix.set($event)" maxlength="20" />
          </div>
          <div>
            <label for="pn-start" class="label">Start at</label>
            <input id="pn-start" type="number" class="input" min="1"
                   [ngModel]="startNumber()" (ngModelChange)="startNumber.set($event)" />
          </div>
          <div>
            <label for="pn-size" class="label">Font size</label>
            <input id="pn-size" type="number" class="input" min="6" max="36"
                   [ngModel]="fontSize()" (ngModelChange)="fontSize.set($event)" />
          </div>
        </div>

        <p class="text-xs text-content-muted">
          Preview: first page will read <span class="font-semibold text-content-secondary">“{{ prefix() }}{{ startNumber() }}”</span>
        </p>
      </div>
    </app-converter-tool>
  `,
})
export class PageNumbersComponent {
  private readonly converter = inject(ConverterService);

  readonly position = signal('bottom-center');
  readonly startNumber = signal(1);
  readonly prefix = signal('');
  readonly fontSize = signal(12);

  readonly convert: ConvertFn = files =>
    this.converter.addPageNumbers(files[0], {
      position: this.position(),
      startNumber: String(this.startNumber()),
      prefix: this.prefix(),
      fontSize: String(this.fontSize()),
    });
}
