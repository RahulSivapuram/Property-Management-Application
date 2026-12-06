import { Component, computed, input, output, signal } from '@angular/core';
import { UI } from './ui';

@Component({
  selector: 'app-set-user-password-dialog',
  standalone: true,
  host: { '(document:keydown.escape)': 'cancel.emit()' },
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-title"
    >
      <form
        class="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
        (submit)="$event.preventDefault(); submit()"
      >
        <div class="flex items-start justify-between">
          <div>
            <h2 id="sp-title" class="text-sm font-bold text-gray-900">
              Change password
            </h2>
            <p class="mt-0.5 text-[11px] text-gray-500">
              For {{ userName() }}. Their current password stops working.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            class="-mr-1 rounded-md px-2 text-lg leading-none text-gray-400 hover:text-gray-700"
            (click)="cancel.emit()"
          >
            ×
          </button>
        </div>

        <div class="mt-4 space-y-4">
          @if (error(); as msg) {
            <p
              class="rounded-lg bg-red-50 px-3 py-2 text-[11px] font-medium text-red-700"
              role="alert"
            >
              {{ msg }}
            </p>
          }
          <div>
            <div class="flex items-center justify-between">
              <label for="sp-new" [class]="lbl">New password</label>
              <button
                type="button"
                class="mb-1 text-[10px] font-semibold text-[#a8203d] hover:underline"
                (click)="generate()"
              >
                Generate
              </button>
            </div>
            <input
              id="sp-new"
              [type]="show() ? 'text' : 'password'"
              autocomplete="new-password"
              [class]="fld"
              [value]="password()"
              (input)="password.set($any($event.target).value)"
            />
            @if (showErrors() && errs()['password']; as m) {
              <p class="mt-1 text-[11px] text-red-600">{{ m }}</p>
            }
          </div>
          <div>
            <label for="sp-confirm" [class]="lbl">Confirm password</label>
            <input
              id="sp-confirm"
              [type]="show() ? 'text' : 'password'"
              autocomplete="new-password"
              [class]="fld"
              [value]="confirm()"
              (input)="confirm.set($any($event.target).value)"
            />
            @if (showErrors() && errs()['confirm']; as m) {
              <p class="mt-1 text-[11px] text-red-600">{{ m }}</p>
            }
          </div>
          <div class="flex items-center justify-between">
            <label
              class="flex cursor-pointer items-center gap-2 text-[11px] text-gray-600"
            >
              <input
                type="checkbox"
                class="h-3.5 w-3.5 accent-[#a8203d]"
                [checked]="show()"
                (change)="show.set(!show())"
              />
              Show password
            </label>
            <button
              type="button"
              class="text-[11px] font-semibold text-gray-500 hover:text-[#a8203d]"
              [disabled]="!password()"
              (click)="copy()"
            >
              {{ copied() ? 'Copied' : 'Copy' }}
            </button>
          </div>
        </div>

        <div class="mt-5 flex justify-end gap-2">
          <button type="button" [class]="ui.btn" (click)="cancel.emit()">
            Cancel
          </button>
          <button type="submit" [class]="ui.btnPrimary" [disabled]="busy()">
            {{ busy() ? 'Saving...' : 'Change password' }}
          </button>
        </div>
      </form>
    </div>
  `,
})
export class SetUserPasswordDialogComponent {
  userName = input.required<string>();
  error = input<string | null>(null);
  busy = input(false);
  save = output<string>();
  cancel = output<void>();

  readonly ui = UI;
  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';
  readonly lbl = 'mb-1 block text-[10px] font-bold text-gray-700';

  password = signal('');
  confirm = signal('');
  show = signal(false);
  copied = signal(false);
  showErrors = signal(false);

  errs = computed(() => {
    const e: Record<string, string> = {};
    if (this.password().length < 8)
      e['password'] = 'Use at least 8 characters.';
    if (this.confirm() !== this.password())
      e['confirm'] = 'The passwords do not match.';
    return e;
  });

  generate() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    const rnd = crypto.getRandomValues(new Uint32Array(12));
    const pw = Array.from(rnd, (n) => chars[n % chars.length]).join('');
    this.password.set(pw);
    this.confirm.set(pw);
    this.show.set(true);
    this.copied.set(false);
  }

  async copy() {
    await navigator.clipboard.writeText(this.password());
    this.copied.set(true);
  }

  submit() {
    if (Object.keys(this.errs()).length) {
      this.showErrors.set(true);
      return;
    }
    this.save.emit(this.password());
  }
}
