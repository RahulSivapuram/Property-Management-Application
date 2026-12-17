import {
  Component,
  OnInit,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  DueView,
  PAYMENT_MODES,
  PaymentInput,
  PaymentMode,
} from '../../../models/rent.model';
import { monthLabel, todayIso } from '../../../shared/dates';
import { formatInr } from '../../../shared/inr.pipe';
import { ModalComponent } from '../../../shared/modal.component';
import { UI } from '../../../shared/ui';
import { IconComponent } from '../../../icon/icon.component';
import { AuthService } from '../../../services/auth.service';

export interface PaymentResult {
  input: PaymentInput;
  receipt?: File;
}

@Component({
  selector: 'app-record-payment-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal
      [heading]="'Record a payment: ' + view().tenantName"
      [subtitle]="subtitle()"
      (closed)="cancel.emit()"
    >
      <form
        id="paymentForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-2 gap-x-4 gap-y-4"
      >
        <label [class]="ui.label">
          <span>Amount <span [class]="ui.req">*</span></span>
          <input
            type="number"
            readonly
            formControlName="amount"
            [class]="ui.input"
          />
          @if (problem(); as p) {
            <span [class]="ui.error">{{ p }}</span>
          }
        </label>

        <label [class]="ui.label">
          Paid on
          <input type="date" formControlName="paidOn" [class]="ui.input" />
        </label>

        <div class="col-span-2 flex flex-col gap-1.5">
          <span class="text-xs font-semibold text-gray-800">How</span>
          <div [class]="ui.segWrap" role="radiogroup" aria-label="Payment mode">
            @for (m of modes; track m) {
              <button
                type="button"
                role="radio"
                [attr.aria-checked]="form.controls.mode.value === m"
                [class]="
                  ui.segBtn +
                  ' whitespace-nowrap ' +
                  (form.controls.mode.value === m ? ui.segOn : ui.segOff)
                "
                (click)="form.controls.mode.setValue(m); cashError.set(null)"
              >
                {{ m }}
              </button>
            }
          </div>
          @if (cashError()) {
            <p class="text-xs text-red-600" role="alert">
              {{ cashError() }}
            </p>
          }
        </div>

        <!-- Payment receipt upload -->
        <div class="col-span-2 space-y-2">
          <label class="text-xs font-semibold text-gray-800">
            Payment receipt
            <span class="font-normal text-gray-400">(Optional)</span>
          </label>

          @if (!selectedReceipt()) {
            <label
              class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 bg-gray-50 px-4 py-6 transition hover:border-[#a8203d] hover:bg-rose-50/30"
            >
              <app-icon name="Upload" [size]="22" />
              <span class="mt-2 text-xs font-semibold text-gray-700">
                Click to upload receipt
              </span>
              <span class="mt-1 text-[10px] text-gray-400">
                PDF, JPG or PNG · Maximum 5 MB
              </span>

              <input
                type="file"
                class="hidden"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                (change)="onReceiptSelected($event)"
              />
            </label>
          } @else {
            <div
              class="flex items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3"
            >
              <div class="flex min-w-0 items-center gap-3">
                <div
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600"
                >
                  <app-icon name="FileCheck" [size]="18" />
                </div>

                <div class="min-w-0">
                  <p class="truncate text-xs font-semibold text-gray-800">
                    {{ selectedReceipt()?.name }}
                  </p>
                  <p class="text-[10px] text-gray-500">
                    {{ (selectedReceipt()!.size / 1024).toFixed(1) }} KB
                  </p>
                </div>
              </div>

              <button
                type="button"
                class="shrink-0 rounded-lg p-2 text-red-500 hover:bg-red-50"
                title="Remove receipt"
                (click)="removeReceipt()"
              >
                <app-icon name="Trash2" [size]="15" />
              </button>
            </div>
          }

          @if (receiptError(); as error) {
            <p class="text-xs text-red-600">{{ error }}</p>
          }
        </div>
      </form>

      <div footer [class]="ui.footer">
        <button
          type="button"
          [class]="ui.btn"
          [disabled]="saving()"
          (click)="cancel.emit()"
        >
          Cancel
        </button>

        <button
          type="submit"
          form="paymentForm"
          [class]="ui.btnPrimary"
          [disabled]="saving()"
        >
          @if (saving()) {
            <span class="flex items-center gap-2">
              <span class="animate-spin">⏳</span>
              Recording...
            </span>
          } @else {
            <app-icon name="Check" [size]="14" />
            Record and make receipt
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class RecordPaymentDialogComponent implements OnInit {
  readonly ui = UI;
  readonly modes = PAYMENT_MODES;

  private auth = inject(AuthService);

  cashError = signal<string | null>(null);

  view = input.required<DueView>();
  save = output<any>();
  cancel = output<void>();
  saving = input(false);
  selectedReceipt = signal<File | null>(null);
  receiptError = signal<string | null>(null);

  form: any = new FormGroup({
    amount: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(1),
    ]),
    paidOn: new FormControl(todayIso(), {
      nonNullable: true,
      validators: Validators.required,
    }),
    mode: new FormControl<PaymentMode>('UPI', { nonNullable: true }),
  });

  subtitle = () => {
    const v = this.view();
    return `${v.unitNumber}, ${v.buildingName} · ${v.due.kind} for ${monthLabel(v.due.month)} · balance ${formatInr(v.balance)}`;
  };

  ngOnInit() {
    this.form.controls.amount.setValue(this.view().balance);
  }

  problem(): string | null {
    const amount = this.form.controls.amount.value;
    if (amount == null)
      return this.form.controls.amount.touched
        ? 'Enter the amount received.'
        : null;
    if (amount <= 0) return 'Enter an amount above zero.';
    if (amount > this.view().balance)
      return `More than the balance of ${formatInr(this.view().balance)}.`;
    return null;
  }

  submit() {
    if (this.saving()) return;

    this.form.markAllAsTouched();

    if (this.form.invalid || this.problem()) return;

    const v: any = this.form.getRawValue();

    if (v.mode === 'Cash' && !this.canUseCash()) {
      this.cashError.set(
        'Only Admin and Super Admin can record cash payments.',
      );
      return;
    }

    this.cashError.set(null);

    this.save.emit({
      input: {
        amount: v.amount ?? 0,
        paidOn: v.paidOn,
        mode: v.mode,
      } as PaymentInput,
      receipt: this.selectedReceipt() ?? undefined,
    });
  }

  onReceiptSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.receiptError.set(null);

    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      this.receiptError.set('Only PDF, JPG and PNG files are allowed.');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.receiptError.set('File size must not exceed 5 MB.');
      input.value = '';
      return;
    }

    this.selectedReceipt.set(file);
  }

  private canUseCash(): boolean {
    const user = this.auth.user() as any;
    const role = user?.role?.role_name ?? user?.role_name ?? user?.role ?? '';

    return ['admin', 'super_admin'].includes(
      String(role).toLowerCase().replace(/\s+/g, '_'),
    );
  }

  removeReceipt() {
    this.selectedReceipt.set(null);
    this.receiptError.set(null);
  }
}
