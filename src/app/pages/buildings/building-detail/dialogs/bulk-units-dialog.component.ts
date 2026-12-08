import { Component, computed, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { map } from 'rxjs';
import {
  describeRange,
  floorLabel,
  Furnishing,
  FURNISHINGS,
  NumberingMode,
  PlannedUnit,
  planUnits,
  UNIT_TYPES,
  UnitTemplate,
  UnitType,
} from '../../../../models/unit.model';

import { ModalComponent } from '../../../../shared/modal.component';
import { IconComponent } from '../../../../icon/icon.component';
import { UI } from '../../../../shared/ui';

export interface BulkResult {
  planned: PlannedUnit[];
  template: UnitTemplate;
}

const PREVIEW_LIMIT = 120;

@Component({
  selector: 'app-bulk-units-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, ModalComponent, IconComponent],
  template: `
    <app-modal heading="Make units in bulk" size="lg" (closed)="cancel.emit()">
      <div
        class="mb-4 flex gap-2 rounded-lg border border-sky-100 bg-sky-50 px-3 py-2.5 text-[11px] leading-relaxed text-sky-900"
      >
        <app-icon name="Info" [size]="14" />
        <p>
          Give a prefix, a start number and how many.
          <b>{{ value().prefix.trim() || 'No prefix' }}</b> from
          <b>{{ value().start ?? '…' }}</b
          >, <b>{{ value().count ?? 0 }}</b> units makes
          <b>{{ range() || '…' }}</b
          >. Or number them floor by floor: A-101, A-102 on floor 1, A-201 on
          floor 2.
        </p>
      </div>

      <form
        id="bulkForm"
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2"
      >
        <div [class]="ui.label + ' sm:col-span-2'">
          Numbering
          <div [class]="ui.segWrap">
            <button
              type="button"
              [class]="seg('sequential')"
              (click)="form.controls.mode.setValue('sequential')"
            >
              One after another
            </button>
            <button
              type="button"
              [class]="seg('byFloor')"
              (click)="form.controls.mode.setValue('byFloor')"
            >
              By floor (101, 201...)
            </button>
          </div>
        </div>

        <label [class]="ui.label">
          Prefix
          <input formControlName="prefix" placeholder="A-" [class]="ui.input" />
          <span [class]="ui.hint">Can be empty</span>
        </label>

        <label [class]="ui.label">
          Start from
          <input type="number" formControlName="start" [class]="ui.input" />
        </label>

        <label [class]="ui.label">
          How many units
          <input type="number" formControlName="count" [class]="ui.input" />
          @if (form.controls.count.invalid && form.controls.count.touched) {
            <span [class]="ui.error">Enter a number from 1 to 500.</span>
          }
        </label>

        <label [class]="ui.label">
          On floor (first floor)
          <select formControlName="firstFloor" [class]="ui.input">
            @for (l of levels(); track l) {
              <option [ngValue]="l">{{ floorLabel(l) }}</option>
            }
          </select>
        </label>

        <label [class]="ui.label">
          Spread across floors
          <input
            type="number"
            formControlName="perFloor"
            placeholder="All on one floor"
            [class]="ui.input"
          />
          <span [class]="ui.hint"
            >Units on each floor; empty puts them all on one floor. Missing
            floors are created.</span
          >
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
          @if (
            form.controls.monthlyRent.invalid &&
            form.controls.monthlyRent.touched
          ) {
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

        <label [class]="ui.label">
          Deposit months *
          <select formControlName="depositMonths" [class]="ui.input">
            @for (m of depositMonthOptions; track m) {
              <option [ngValue]="m">
                {{ m }} {{ m === 1 ? 'month' : 'months' }}
              </option>
            }
          </select>
        </label>

        <label [class]="ui.label">
          Security deposit
          <input
            type="number"
            [value]="calculatedDeposit()"
            readonly
            [class]="ui.input + ' bg-gray-50'"
          />
          <span [class]="ui.hint"> Monthly rent × deposit months </span>
        </label>

        <label [class]="ui.label">
          Furnishing
          <select formControlName="furnishing" [class]="ui.input">
            @for (f of furnishings; track f) {
              <option [value]="f">{{ f }}</option>
            }
          </select>
        </label>
      </form>

      <div class="mt-5 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div class="mb-2 flex items-center justify-between">
          <p class="flex items-center gap-1.5 text-xs font-bold text-gray-800">
            <app-icon name="Eye" [size]="14" /> Preview: {{ planned().length }}
            {{ planned().length === 1 ? 'unit' : 'units' }}
          </p>
          @if (range()) {
            <span
              class="rounded-md bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-[#a8203d]"
              >{{ range() }}</span
            >
          }
        </div>

        <div class="flex flex-wrap gap-1.5">
          @for (p of preview(); track p.number) {
            <span
              [class]="
                'rounded-md border px-2 py-0.5 text-[10px] font-medium ' +
                (conflicts().has(p.number)
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-gray-200 bg-white text-gray-700')
              "
              >{{ p.number }}</span
            >
          } @empty {
            <span [class]="ui.hint"
              >Fill in start and how many to see the numbers.</span
            >
          }
          @if (planned().length > preview().length) {
            <span class="px-1 py-0.5 text-[10px] text-gray-400"
              >+{{ planned().length - preview().length }} more</span
            >
          }
        </div>

        @if (conflicts().size) {
          <p class="mt-2" [class]="ui.error">
            {{ conflicts().size }} of these numbers already exist in this
            building (shown in red). Change the prefix or start number.
          </p>
        }
      </div>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>

        <button
          type="submit"
          form="bulkForm"
          [class]="ui.btnPrimary"
          [disabled]="!canSave() || saving()"
        >
          @if (saving()) {
            <span class="spinner-border spinner-border-sm me-2"></span>
            Creating units...
          } @else {
            <app-icon name="Wand2" [size]="14" />
            Make {{ planned().length }}
            {{ planned().length === 1 ? 'unit' : 'units' }}
          }
        </button>
      </div>
    </app-modal>
  `,
})
export class BulkUnitsDialogComponent {
  readonly ui = UI;
  readonly unitTypes = UNIT_TYPES;
  readonly furnishings = FURNISHINGS;
  readonly floorLabel = floorLabel;

  levels = input.required<number[]>();
  taken = input<string[]>([]);
  saving = input(false);

  save = output<BulkResult>();
  cancel = output<void>();
  readonly depositMonthOptions = [1, 2, 3, 4, 5, 6];

  form = new FormGroup({
    mode: new FormControl<NumberingMode>('sequential', { nonNullable: true }),
    prefix: new FormControl('', { nonNullable: true }),
    start: new FormControl<number | null>(101, [
      Validators.required,
      Validators.min(0),
    ]),
    count: new FormControl<number | null>(10, [
      Validators.required,
      Validators.min(1),
      Validators.max(500),
    ]),
    firstFloor: new FormControl(0, { nonNullable: true }),
    perFloor: new FormControl<number | null>(null, Validators.min(0)),
    type: new FormControl<UnitType>('2 BHK', { nonNullable: true }),
    monthlyRent: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    maintenance: new FormControl<number | null>(0, Validators.min(0)),

    parkingFees: new FormControl<number | null>(0, [Validators.min(0)]),

    depositMonths: new FormControl(2, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    furnishing: new FormControl<Furnishing>('Unfurnished', {
      nonNullable: true,
    }),
  });

  value = toSignal(
    this.form.valueChanges.pipe(map(() => this.form.getRawValue())),
    {
      initialValue: this.form.getRawValue(),
    },
  );

  planned = computed<PlannedUnit[]>(() => {
    const v = this.value();
    if (v.start == null || v.count == null || v.count < 1 || v.count > 500)
      return [];
    return planUnits({
      mode: v.mode,
      prefix: v.prefix.trim(),
      start: v.start,
      count: v.count,
      firstFloor: v.firstFloor,
      perFloor: v.perFloor || null,
    });
  });

  preview = computed(() => this.planned().slice(0, PREVIEW_LIMIT));
  range = computed(() => describeRange(this.planned()));

  conflicts = computed(() => {
    const taken = new Set(this.taken());
    return new Set(
      this.planned()
        .filter((p) => taken.has(p.number.toLowerCase()))
        .map((p) => p.number),
    );
  });

  canSave(): boolean {
    return (
      this.form.valid &&
      this.planned().length > 0 &&
      this.conflicts().size === 0
    );
  }

  seg(mode: NumberingMode): string {
    return `${this.ui.segBtn} ${this.value().mode === mode ? this.ui.segOn : this.ui.segOff}`;
  }

  calculatedDeposit = computed(() => {
    const v = this.value();

    return (Number(v.monthlyRent) || 0) * (Number(v.depositMonths) || 0);
  });

  submit() {
    if (this.saving()) return;

    if (!this.canSave()) {
      this.form.markAllAsTouched();
      return;
    }

    const v = this.form.getRawValue();

    this.save.emit({
      planned: this.planned(),
      template: {
        type: v.type,
        monthlyRent: v.monthlyRent ?? 0,
        maintenance: v.maintenance ?? 0,
        parkingFees: v.parkingFees ?? 0,
        depositMonths: v.depositMonths,
        securityDeposit: this.calculatedDeposit(),
        furnishing: v.furnishing,
      },
    });
  }
}
