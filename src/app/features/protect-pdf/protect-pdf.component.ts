import { Component, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConverterToolComponent, ConvertFn } from '../../shared/components/converter-tool/converter-tool.component';
import { ConverterService } from '../../core/services/converter.service';

@Component({
  selector: 'app-protect-pdf',
  standalone: true,
  imports: [FormsModule, ConverterToolComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-converter-tool
      toolId="protect-pdf"
      accept="application/pdf,.pdf"
      uploadLabel="Drop the PDF you want to protect"
      uploadSublabel="Encryption is applied to the whole document"
      actionLabel="Protect PDF"
      downloadLabel="Download protected PDF"
      [canRun]="valid()"
      blockedReason="Choose an open password of at least 4 characters"
      privacyNote="Passwords are used only for this conversion and never stored."
      [convert]="convert">

      <div toolOptions class="space-y-4">
        <div>
          <label for="pp-user" class="label">Open password</label>
          <input id="pp-user" type="password" class="input" autocomplete="new-password"
                 placeholder="Required to open the document"
                 [ngModel]="userPassword()" (ngModelChange)="userPassword.set($event)" />
          @if (userPassword() && userPassword().length < 4) {
            <p class="mt-1.5 text-xs text-red-600 dark:text-red-400">Use at least 4 characters.</p>
          } @else {
            <p class="mt-1.5 text-xs text-content-muted">Anyone opening the PDF will need this password.</p>
          }
        </div>

        <div>
          <label for="pp-owner" class="label">Permissions password <span class="font-normal text-content-muted">(optional)</span></label>
          <input id="pp-owner" type="password" class="input" autocomplete="new-password"
                 placeholder="Restricts editing, printing and copying"
                 [ngModel]="ownerPassword()" (ngModelChange)="ownerPassword.set($event)" />
          <p class="mt-1.5 text-xs text-content-muted">
            Set a different password here to allow reading but restrict changes. Keep a copy — it cannot be recovered.
          </p>
        </div>
      </div>
    </app-converter-tool>
  `,
})
export class ProtectPdfComponent {
  private readonly converter = inject(ConverterService);

  readonly userPassword = signal('');
  readonly ownerPassword = signal('');

  readonly valid = computed(() => this.userPassword().length >= 4);

  readonly convert: ConvertFn = files =>
    this.converter.protectPdf(files[0], this.userPassword(), this.ownerPassword() || undefined);
}
