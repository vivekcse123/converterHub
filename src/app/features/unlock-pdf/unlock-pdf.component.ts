import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-unlock-pdf',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="unlock-pdf"
      accept="application/pdf,.pdf"
      uploadLabel="Drop your protected PDF here"
      uploadSublabel="Only unlock documents you have the right to access"
      actionLabel="Remove protection"
      downloadLabel="Download unlocked PDF"
      privacyNote="Passwords are used only for this conversion and never stored."
      [convert]="convert">

      <div toolOptions>
        <label for="up-pass" class="label">Current password <span class="font-normal text-content-muted">(if the file has one)</span></label>
        <input id="up-pass" type="password" class="input" autocomplete="off"
               placeholder="Leave blank for permission-only restrictions"
               [ngModel]="password()" (ngModelChange)="password.set($event)" />
        <p class="mt-1.5 text-xs text-content-muted">
          Some PDFs only restrict printing or copying and open without a password — leave this blank for those.
        </p>
      </div>
    </app-converter-tool>
  `,
})
export class UnlockPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly password = signal('');

  readonly convert: ConvertFn = files => this.converter.unlockPdf(files[0], this.password());
}
