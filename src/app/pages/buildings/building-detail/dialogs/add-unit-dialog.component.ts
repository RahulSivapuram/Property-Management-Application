import { Component, input, output } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ModalComponent } from '../../../../shared/modal.component';
import { IconComponent } from '../../../../icon/icon.component';
import {
  floorLabel,
  Furnishing,
  FURNISHINGS,
  UNIT_TYPES,
  UnitInput,
  UnitType,
} from '../../../../models/unit.model';
import { UI } from '../../../../shared/ui';

@Component({
  selector: 'app-add-unit-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal
      heading="Add a unit"
      subtitle="Its rent, size and parking."
      (closed)="cancel.emit()"
    >
      <form
        id="addUnitForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2"
      >
        <label [class]="ui.label">
          <span>Unit number <span [class]="ui.req">*</span></span>
          <input
            formControlName="number"
            placeholder="A-101"
            [class]="ui.input"
          />
          @if (show('number')) {
            <span [class]="ui.error">
              {{
                form.controls.number.hasError('taken')
                  ? 'This unit number already exists.'
                  : 'Unit number is required.'
              }}
            </span>
          }
        </label>

        <label [class]="ui.label">
          Floor
          <select formControlName="floorLevel" [class]="ui.input">
            @for (l of levels(); track l) {
              <option [ngValue]="l">{{ floorLabel(l) }}</option>
            }
          </select>
        </label>

        <label [class]="ui.label">
          Type
          <select formControlName="type" [class]="ui.input">
            @for (t of unitTypes; track t) {
              <option [value]="t">{{ t }}</option>
            }
          </select>
        </label>

        <label [class]="ui.label">
          <span>Monthly rent <span [class]="ui.req">*</span></span>
          <input
            type="number"
            formControlName="monthlyRent"
            [class]="ui.input"
          />
          @if (show('monthlyRent')) {
            <span [class]="ui.error">Enter the monthly rent.</span>
          }
        </label>

        <label [class]="ui.label">
          Maintenance
          <input
            type="number"
            formControlName="maintenance"
            min="0"
            [class]="ui.input"
          />
        </label>

        <label [class]="ui.label">
          Parking fees
          <input
            type="number"
            formControlName="parkingFees"
            min="0"
            [class]="ui.input"
            placeholder="Enter parking fees"
          />
        </label>

        <!-- <label [class]="ui.label">
          <span>Deposit months <span [class]="ui.req">*</span></span>
          <select formControlName="depositMonths" [class]="ui.input">
            @for (m of depositMonthOptions; track m) {
              <option [ngValue]="m">
                {{ m }} {{ m === 1 ? 'month' : 'months' }}
              </option>
            }
          </select>
        </label> -->

        <label [class]="ui.label">
          Furnishing
          <select formControlName="furnishing" [class]="ui.input">
            @for (f of furnishings; track f) {
              <option [value]="f">{{ f }}</option>
            }
          </select>
        </label>

        <div [class]="ui.label">
          Status
          <div [class]="ui.segWrap">
            <button
              type="button"
              [class]="seg('vacant')"
              (click)="form.controls.status.setValue('vacant')"
            >
              Vacant
            </button>
            <button
              type="button"
              [class]="seg('maintenance')"
              (click)="form.controls.status.setValue('maintenance')"
            >
              Under maintenance
            </button>
          </div>
        </div>

        <!-- Security Deposit - Full Width -->
        <div class="col-span-2 w-full space-y-3">
          <label class="block text-sm font-medium">Security Deposit</label>

          <!-- Deposit mode -->
          <div class="grid grid-cols-2 gap-3 w-full">
            <button
              type="button"
              (click)="depositMode.setValue('months')"
              [class]="
                depositMode.value === 'months'
                  ? 'w-full rounded-lg border border-rose-300 bg-rose-50 text-rose-700 px-4 py-2.5 text-sm font-medium'
                  : 'w-full rounded-lg border border-gray-200 bg-white text-gray-600 px-4 py-2.5 text-sm font-medium'
              "
            >
              Based on months
            </button>

            <!-- <button
              type="button"
              (click)="depositMode.setValue('custom')"
              [class]="
                depositMode.value === 'custom'
                  ? 'w-full rounded-lg border border-rose-300 bg-rose-50 text-rose-700 px-4 py-2.5 text-sm font-medium'
                  : 'w-full rounded-lg border border-gray-200 bg-white text-gray-600 px-4 py-2.5 text-sm font-medium'
              "
            >
              Custom amount
            </button> -->
          </div>

          @if (depositMode.value === 'months') {
            <div class="w-full">
              <label class="block text-sm text-gray-500 mb-1">
                Deposit months
              </label>

              <select
                class="w-full rounded-lg border border-gray-200 px-3 py-2.5"
                [formControl]="form.controls.depositMonths"
              >
                @for (month of depositMonthOptions; track month) {
                  <option [value]="month">{{ month }} months</option>
                }
              </select>
            </div>
          } @else {
            <!-- <div class="w-full">
              <label class="block text-sm text-gray-500 mb-1">
                Custom deposit amount (₹)
              </label>

              <input
                type="number"
                min="0"
                placeholder="Enter security deposit"
                class="w-full rounded-lg border border-gray-200 px-3 py-2.5"
                [formControl]="form.controls.securityDeposit"
              />
            </div> -->
          }

          <!-- Deposit summary -->
          <div
            class="w-full rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5"
          >
            <div class="flex justify-between items-center">
              <span class="text-sm text-gray-500">Security deposit</span>
              <span class="font-semibold text-gray-900">
                ₹{{ form.controls.securityDeposit.value || 0 }}
              </span>
            </div>
          </div>
        </div>
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button
          type="submit"
          form="addUnitForm"
          [class]="ui.btnPrimary"
          [disabled]="saving() || form.invalid"
        >
          @if (saving()) {
            <span class="spinner-border spinner-border-sm me-2"></span>
            Saving...
          } @else {
            <app-icon name="Check" [size]="14" /> Save
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class AddUnitDialogComponent {
  readonly ui = UI;
  readonly unitTypes = UNIT_TYPES;
  readonly furnishings = FURNISHINGS;
  readonly floorLabel = floorLabel;

  readonly depositMonthOptions = [3, 4, 5, 6];

  levels = input.required<number[]>();
  taken = input<string[]>([]);

  save = output<UnitInput>();
  cancel = output<void>();

  saving = input(false);
  depositMode = new FormControl<'months' | 'custom'>('months', {
    nonNullable: true,
  });

  form = new FormGroup({
    number: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        (c: AbstractControl) =>
          this.taken().includes(
            String(c.value ?? '')
              .trim()
              .toLowerCase(),
          )
            ? { taken: true }
            : null,
      ],
    }),
    floorLevel: new FormControl(0, { nonNullable: true }),
    type: new FormControl<UnitType>('2 BHK', { nonNullable: true }),
    monthlyRent: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    maintenance: new FormControl<number | null>(0, Validators.min(0)),

    parkingFees: new FormControl<number | null>(0, Validators.min(0)),

    depositMonths: new FormControl(2, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(3)],
    }),

    securityDeposit: new FormControl<number | null>({
      value: 0,
      disabled: true,
    }),
    furnishing: new FormControl<Furnishing>('Unfurnished', {
      nonNullable: true,
    }),
    status: new FormControl<'vacant' | 'maintenance'>('vacant', {
      nonNullable: true,
    }),
  });

  constructor() {
    this.form.controls.monthlyRent.valueChanges.subscribe(() =>
      this.updateSecurityDeposit(),
    );

    this.form.controls.depositMonths.valueChanges.subscribe(() =>
      this.updateSecurityDeposit(),
    );

    this.depositMode.valueChanges.subscribe((mode) => {
      const deposit = this.form.controls.securityDeposit;

      if (mode === 'custom') {
        deposit.enable();
      } else {
        deposit.disable();
        this.updateSecurityDeposit();
      }
    });
  }

  show(name: 'number' | 'monthlyRent'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  seg(status: 'vacant' | 'maintenance'): string {
    return `${this.ui.segBtn} ${this.form.controls.status.value === status ? this.ui.segOn : this.ui.segOff}`;
  }

  submit() {
    if (this.saving()) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();

    this.save.emit({
      number: v.number.trim(),
      floorLevel: v.floorLevel,
      type: v.type,
      monthlyRent: v.monthlyRent ?? 0,
      maintenance: v.maintenance ?? 0,
      parkingFees: v.parkingFees ?? 0,
      depositMonths: v.depositMonths,
      securityDeposit: v.securityDeposit ?? 0,
      furnishing: v.furnishing,
      status: v.status,
    });
  }

  updateSecurityDeposit() {
    const rent = Number(this.form.controls.monthlyRent.value) || 0;
    const months = this.form.controls.depositMonths.value;

    this.form.controls.securityDeposit.setValue(rent * months);
  }
}
