import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  BRAND_PRESETS,
  OwnerSettings,
  SINGLE_COLOURS,
} from '../../models/owner-settings.model';
import { OwnerSettingsService } from '../../services/owner-settings.service';

import { IconComponent } from '../../icon/icon.component';
import { UI } from '../../shared/ui';
import { NotificationService } from '../../services/notification.service';
import { toNationalMobile } from '../../shared/phone';

const mobile = (c: AbstractControl) =>
  !c.value || toNationalMobile(c.value) ? null : { mobile: true };
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/;
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/;

@Component({
  selector: 'app-owner-settings-page',
  standalone: true,
  imports: [ReactiveFormsModule, IconComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './owner-settings-page.component.html',
})
export class OwnerSettingsPageComponent {
  readonly ui = UI;
  readonly presets = BRAND_PRESETS;
  readonly singles = SINGLE_COLOURS;
  readonly days = Array.from({ length: 28 }, (_, i) => i + 1);
  private svc = inject(OwnerSettingsService);
  private s: any = this.svc.settings();
  notify = inject(NotificationService);

  form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    legalName: new FormControl('', { nonNullable: true }),
    contactPerson: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true, validators: mobile }),
    email: new FormControl('', {
      nonNullable: true,
      validators: Validators.email,
    }),
    gstin: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(GSTIN),
    }),
    pan: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(PAN),
    }),
    address: new FormControl('', { nonNullable: true }),
    city: new FormControl('', { nonNullable: true }),
    dueDay: new FormControl(5, { nonNullable: true }),
    lateFee: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)],
    }),
    upiId: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/),
    }),
    whatsapp: new FormControl('', { nonNullable: true, validators: mobile }),
  });
  brand = signal('crimson');
  saved = signal(false);
  tried = signal(false);

  pw = new FormGroup({
    current: new FormControl('', { nonNullable: true }),
    next: new FormControl('', { nonNullable: true }),
  });
  pwMsg = signal<{ text: string; ok: boolean } | null>(null);

  ngOnInit() {
    this.svc.load().subscribe({
      next: (s) => {
        this.form.patchValue(s);
        this.brand.set(s.brand);
      },
      error: () => this.notify.warning('Could not load the settings.'),
    });
  }

  err(name: keyof typeof this.form.controls, text: string): string | null {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || this.tried()) ? text : null;
  }

  save() {
    this.tried.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      console.log('Form Errors:');

      Object.keys(this.form.controls).forEach((key) => {
        const control = this.form.get(key);

        if (control?.invalid) {
          console.log(key, {
            value: control.value,
            errors: control.errors,
            touched: control.touched,
          });
        }
      });

      return;
    }
    const v = this.form.getRawValue();
    const clean: OwnerSettings = {
      ...v,
      name: v.name.trim(),
      phone: toNationalMobile(v.phone) ?? '',
      whatsapp: toNationalMobile(v.whatsapp) ?? '',
      gstin: v.gstin.toUpperCase(),
      pan: v.pan.toUpperCase(),
      dueDay: Number(v.dueDay),
      lateFee: Number(v.lateFee),
      brand: this.brand(),
    };
    this.svc.save(clean).subscribe({
      next: () => {
        this.saved.set(true);
        this.notify.success('Owner Saved Successfull');
        setTimeout(() => this.saved.set(false), 4000);
      },
      error: (e) => {
        console.log(e);

        const d = e.error?.detail;
        this.notify.warning(
          typeof d === 'string'
            ? d
            : (d?.[0]?.msg ?? 'Could not save the settings.'),
        );
      },
    });
  }

  changePassword() {
    const { current, next } = this.pw.getRawValue();
    if (!current)
      return this.pwMsg.set({
        text: 'Enter your current password.',
        ok: false,
      });
    if (next.length < 8)
      return this.pwMsg.set({
        text: 'The new password needs at least 8 characters.',
        ok: false,
      });
    if (next === current)
      return this.pwMsg.set({
        text: 'The new password must be different.',
        ok: false,
      });
    this.svc.changePassword(current, next).subscribe({
      next: () => {
        this.pw.reset();
        this.pwMsg.set({ text: 'Password changed.', ok: true });
        this.notify.success('Password Changed Successfully');
      },
      error: (e) =>
        this.pwMsg.set({
          text:
            typeof e.error?.detail === 'string'
              ? e.error.detail
              : 'Could not change the password.',
          ok: false,
        }),
    });
  }
}
