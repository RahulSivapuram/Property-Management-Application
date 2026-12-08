import { Component, OnInit, input, output, signal } from '@angular/core';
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

export interface PaymentResult {
  input: PaymentInput;
  sendReceipt: boolean;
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
          <input type="number" formControlName="amount" [class]="ui.input" />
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
                (click)="form.controls.mode.setValue(m)"
              >
                {{ m }}
              </button>
            }
          </div>
        </div>

        <label [class]="ui.label + ' col-span-2'">
          Reference (UTR, cheque no.)
          <input formControlName="reference" [class]="ui.input" />
        </label>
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

  view = input.required<DueView>();
  save = output<any>();
  cancel = output<void>();
  saving = input(false);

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
    reference: new FormControl('', { nonNullable: true }),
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

    this.save.emit({
      amount: v.amount ?? 0,
      paidOn: v.paidOn,
      mode: v.mode,
      reference: v.reference.trim() || undefined,
    });
  }
}
