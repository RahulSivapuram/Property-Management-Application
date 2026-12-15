import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environment';

@Component({
  selector: 'app-setup-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './setup-page.component.html',
})
export class SetupPageComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly bars = [38, 52, 44, 66, 58, 82];

  readonly business = environment.BUSINESS;

  fields = [
    { name: 'full_name', label: 'Full name', type: 'text', auto: 'name' },
    { name: 'phone', label: 'Phone', type: 'tel', auto: 'tel' },
    { name: 'email', label: 'Email', type: 'email', auto: 'username' },
    {
      name: 'password',
      label: 'Password (min 10 characters)',
      type: 'password',
      auto: 'new-password',
    },
    {
      name: 'confirm',
      label: 'Confirm password',
      type: 'password',
      auto: 'new-password',
    },
    {
      name: 'setup_token',
      label: 'Setup token',
      type: 'password',
      auto: 'off',
    },
  ] as const;

  form = new FormGroup({
    full_name: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(10)],
    }),
    confirm: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
    setup_token: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
  });

  busy = signal(false);
  error = signal('');

  async submit() {
    this.error.set('');
    const v = this.form.getRawValue();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return this.error.set(
        'Fill in every field (password must be at least 10 characters).',
      );
    }
    if (v.password !== v.confirm)
      return this.error.set('Passwords do not match.');

    this.busy.set(true);
    try {
      const { confirm, ...payload } = v;
      await this.auth.setup(payload);
      await this.auth.login(v.email, v.password); // sign them straight in
      await this.router.navigateByUrl('/dashboard');
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
