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
          Area (sq ft)
          <input type="number" formControlName="areaSqFt" [class]="ui.input" />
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
            [class]="ui.input"
          />
        </label>

        <label [class]="ui.label">
          Security deposit
          <input
            type="number"
            formControlName="securityDeposit"
            [class]="ui.input"
          />
        </label>

        <label [class]="ui.label">
          Parking
          <input formControlName="parking" [class]="ui.input" />
          <span [class]="ui.hint">Slot, for example P1-04, 2 cars</span>
        </label>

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
      </form>

      <div footer [class]="ui.footer">
        <button type="button" [class]="ui.btn" (click)="cancel.emit()">
          Cancel
        </button>
        <button type="submit" form="addUnitForm" [class]="ui.btnPrimary">
          <app-icon name="Check" [size]="14" /> Save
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

  levels = input.required<number[]>();
  taken = input<string[]>([]);

  save = output<UnitInput>();
  cancel = output<void>();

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
    areaSqFt: new FormControl<number | null>(null, Validators.min(0)),
    monthlyRent: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
    ]),
    maintenance: new FormControl<number | null>(null, Validators.min(0)),
    securityDeposit: new FormControl<number | null>(null, Validators.min(0)),
    parking: new FormControl('', { nonNullable: true }),
    furnishing: new FormControl<Furnishing>('Unfurnished', {
      nonNullable: true,
    }),
    status: new FormControl<'vacant' | 'maintenance'>('vacant', {
      nonNullable: true,
    }),
  });

  show(name: 'number' | 'monthlyRent'): boolean {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  seg(status: 'vacant' | 'maintenance'): string {
    return `${this.ui.segBtn} ${this.form.controls.status.value === status ? this.ui.segOn : this.ui.segOff}`;
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.save.emit(
      {
        number: v.number.trim(),
        floorLevel: v.floorLevel,
        type: v.type,
        areaSqFt: v.areaSqFt ?? undefined,
        monthlyRent: v.monthlyRent ?? 0,
        maintenance: v.maintenance ?? 0,
        securityDeposit: v.securityDeposit ?? 0,
        parking: v.parking.trim() || undefined,
        furnishing: v.furnishing,
        status: v.status,
      },
      // {
      //   number: 'A-101',
      //   floorLevel: 0,
      //   type: '2 BHK',
      //   areaSqFt: 1200,
      //   monthlyRent: 35000,
      //   maintenance: 3000,
      //   securityDeposit: 120000,
      //   parking: 'P1-01',
      //   furnishing: 'Unfurnished',
      //   status: 'vacant',
      // },
    );
  }
}
