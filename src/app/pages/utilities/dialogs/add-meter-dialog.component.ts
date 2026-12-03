import {
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import {
  MeterInput,
  UTILITY_KINDS,
  UtilityKind,
} from '../../../models/utility.model';
import { UI } from '../../../shared/ui';

export interface MeterBuildingOption {
  id: number;
  name: string;
}

export interface MeterUnitOption {
  id: number;
  buildingId: number;
  number: string;
  floorLevel: number;
}

interface Form {
  kind: UtilityKind;
  buildingId: number;
  where: 'common' | 'unit';
  unitId: number | null;
  name: string;
  serial: string;
  ratePerUnit: string;
  fixedCharge: string;
  openingReading: string;
}

type TextField =
  | 'name'
  | 'serial'
  | 'ratePerUnit'
  | 'fixedCharge'
  | 'openingReading';

const num = (s: string) => Number(s.replace(/,/g, '').trim());

@Component({
  selector: 'app-add-meter-dialog',
  standalone: true,
  templateUrl: './add-meter-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class AddMeterDialogComponent implements OnInit {
  buildings = input.required<MeterBuildingOption[]>();
  units = input.required<MeterUnitOption[]>();
  defaultBuildingId = input<number | null>(null);
  defaultKind = input<UtilityKind>('electricity');
  /** A message from the page, e.g. "Unit A-101 already has an electricity meter." */
  error = input<string | null>(null);
  save = output<MeterInput>();
  cancel = output<void>();

  readonly ui = UI;
  readonly kinds = UTILITY_KINDS;

  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';
  readonly lbl = 'mb-1 block text-[10px] font-bold text-gray-700';
  readonly errCls = 'mt-1 text-[11px] text-red-600';

  /** Errors stay hidden until the person tries to save. */
  showErrors = signal(false);
  form = signal<Form>({
    kind: 'electricity',
    buildingId: 0,
    where: 'common',
    unitId: null,
    name: '',
    serial: '',
    ratePerUnit: '',
    fixedCharge: '0',
    openingReading: '0',
  });

  ngOnInit() {
    this.form.update((f) => ({
      ...f,
      kind: this.defaultKind(),
      buildingId: this.defaultBuildingId() || this.buildings()[0]?.id || 0,
    }));
  }

  /** Units of the picked building, for the "A unit" choice. */
  unitChoices = computed(() =>
    this.units().filter((u) => u.buildingId === this.form().buildingId),
  );
  errs = computed(() => this.validate());

  // ---------- inputs ----------

  onText(key: TextField, e: Event) {
    this.form.update((f) => ({
      ...f,
      [key]: (e.target as HTMLInputElement).value,
    }));
  }

  setKind(kind: UtilityKind) {
    this.form.update((f) => ({ ...f, kind }));
  }

  setWhere(where: 'common' | 'unit') {
    this.form.update((f) => ({
      ...f,
      where,
      unitId: where === 'common' ? null : f.unitId,
    }));
  }

  onBuilding(e: Event) {
    // A unit belongs to one building, so the pick is cleared.
    this.form.update((f) => ({
      ...f,
      buildingId: Number((e.target as HTMLSelectElement).value),
      unitId: null,
    }));
  }

  onUnit(e: Event) {
    this.form.update((f) => ({
      ...f,
      unitId: Number((e.target as HTMLSelectElement).value) || null,
    }));
  }

  // ---------- save ----------

  submit() {
    if (Object.keys(this.errs()).length) {
      this.showErrors.set(true);
      return;
    }
    this.save.emit(this.toInput());
  }

  // ---------- internals ----------

  private validate(): Record<string, string> {
    const f = this.form();
    const e: Record<string, string> = {};
    if (!f.buildingId) e['buildingId'] = 'Pick the building.';
    if (f.where === 'unit' && !f.unitId)
      e['unitId'] = 'Pick the unit this meter serves.';
    if (!f.name.trim()) e['name'] = 'Enter the meter name, e.g. TS-A101.';
    if (!f.serial.trim()) e['serial'] = 'Enter the meter ID.';
    if (!f.ratePerUnit.trim() || !(num(f.ratePerUnit) > 0))
      e['ratePerUnit'] = 'Enter the rate per unit.';
    if (f.fixedCharge.trim() && !(num(f.fixedCharge) >= 0))
      e['fixedCharge'] = 'Enter 0 or more.';
    if (!f.openingReading.trim() || !(num(f.openingReading) >= 0))
      e['openingReading'] = 'Enter the reading on the meter now.';
    return e;
  }

  private toInput(): MeterInput {
    const f = this.form();
    return {
      buildingId: f.buildingId,
      kind: f.kind,
      name: f.name.trim(),
      serial: f.serial.trim(),
      unitId: f.where === 'unit' ? (f.unitId ?? undefined) : undefined,
      ratePerUnit: num(f.ratePerUnit),
      fixedCharge: num(f.fixedCharge) || 0,
      openingReading: num(f.openingReading),
    };
  }
}
