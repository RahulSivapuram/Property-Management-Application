import { Component, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { environment } from '../../../environment';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login-page.component.html',
  styles: [
    `
      @keyframes drift {
        0%,
        100% {
          transform: translate3d(0, 0, 0) scale(1);
        }
        33% {
          transform: translate3d(40px, -30px, 0) scale(1.12);
        }
        66% {
          transform: translate3d(-30px, 30px, 0) scale(0.94);
        }
      }
      @keyframes float {
        0%,
        100% {
          transform: translateY(0) rotate(var(--r, 0deg));
        }
        50% {
          transform: translateY(-12px) rotate(var(--r, 0deg));
        }
      }
      @keyframes rise {
        from {
          opacity: 0;
          transform: translateY(18px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      @keyframes shake {
        0%,
        100% {
          transform: translateX(0);
        }
        20%,
        60% {
          transform: translateX(-7px);
        }
        40%,
        80% {
          transform: translateX(7px);
        }
      }
      @keyframes sheen {
        from {
          transform: translateX(-120%) skewX(-20deg);
        }
        to {
          transform: translateX(260%) skewX(-20deg);
        }
      }
      @keyframes grow {
        from {
          transform: scaleY(0.1);
        }
        to {
          transform: scaleY(1);
        }
      }
      .blob {
        animation: drift 18s ease-in-out infinite;
      }
      .float {
        animation: float 7s ease-in-out infinite;
      }
      .rise {
        opacity: 0;
        animation: rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) forwards;
        animation-delay: var(--d, 0s);
      }
      .shake {
        animation: shake 0.45s ease-in-out;
      }
      .bar {
        transform-origin: bottom;
        animation: grow 0.9s cubic-bezier(0.2, 0.7, 0.2, 1) both;
        animation-delay: var(--d, 0.6s);
      }
      .sheen::after {
        content: '';
        position: absolute;
        inset: 0;
        width: 40%;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.35),
          transparent
        );
        transform: translateX(-120%) skewX(-20deg);
      }
      .sheen:hover::after {
        animation: sheen 0.9s ease;
      }
      @media (prefers-reduced-motion: reduce) {
        .blob,
        .float,
        .shake,
        .bar,
        .sheen:hover::after {
          animation: none;
        }
        .rise {
          animation: none;
          opacity: 1;
        }
      }
    `,
  ],
})
export class LoginPageComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  needsSetup = signal(false);

  readonly business = environment.BUSINESS;

  readonly year = new Date().getFullYear();
  readonly bars = [38, 52, 44, 66, 58, 82];

  form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: Validators.required,
    }),
  });

  showPassword = signal(false);
  busy = signal(false);
  error = signal('');
  notice = signal('');
  shake = signal(false);

  constructor() {
    this.auth.needsSetup().then((v) => {
      this.needsSetup.set(v);
      console.log(this.needsSetup());
    });
  }

  async submit() {
    this.notice.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.fail('Enter your email and password.');
      return;
    }
    const { email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.login(email, password);
      await this.router.navigateByUrl(this.returnUrl());
    } catch (e) {
      this.fail((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  forgot() {
    this.error.set('');
    this.notice.set('Ask your administrator to reset your password.');
  }

  private returnUrl(): string {
    const url = this.route.snapshot.queryParamMap.get('returnUrl');
    return url &&
      url.startsWith('/') &&
      !url.startsWith('//') &&
      !url.startsWith('/login')
      ? url
      : '/dashboard';
  }

  private fail(message: string) {
    this.error.set(message);
    this.shake.set(false);
    setTimeout(() => this.shake.set(true), 0);
  }
}
