import { Component, computed, input, output, signal } from '@angular/core';
import {
  DEPOSIT_MODES,
  DOCUMENT_CHECKLIST,
  DepositMode,
  ID_TYPES,
  IdType,
  TenantInput,
} from '../../../models/tenant.model';
import { Unit, floorLabel } from '../../../models/unit.model';
import { formatInr } from '../../../shared/inr.pipe';
import { UI } from '../../../shared/ui';
import { defaultLeaseEnd, formatDate, todayIso } from '../../../shared/dates';
import { tenDigitMobile } from '../../../shared/whatsapp';

/** A vacant unit the tenant can move into, with its building's name for the card. */
export interface VacantUnitOption {
  unit: Unit;
  building: string;
}

export interface AddTenantResult {
  input: TenantInput;
  /** true = "Activate tenant" (unit becomes occupied), false = "Save as draft" */
  activate: boolean;
}

/** Every text box is kept as a string so typing "" or "12." never fights the cursor.
 *  Numbers are parsed once, on save. */
interface Form {
  name: string;
  mobile: string;
  email: string;
  idType: IdType;
  idNumber: string;
  worksAt: string;
  occupants: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRent: string;
  maintenance: string;
  rentDueDay: string;
  annualHikePct: string;
  securityDeposit: string;
  depositReceived: string;
  depositMode: DepositMode;
  depositDate: string;
}

type TextField = {
  [K in keyof Form]: Form[K] extends string
    ? string extends Form[K]
      ? K
      : never
    : never;
}[keyof Form];

type Errors = Record<number, Record<string, string>>;

const STEPS = [
  'Unit',
  'Tenant details',
  'Documents',
  'Rent',
  'Deposit',
  'Activate',
] as const;
const num = (s: string) => Number(s.replace(/,/g, '').trim());
const isWhole = (n: number) => Number.isInteger(n);

@Component({
  selector: 'app-add-tenant-dialog',
  standalone: true,
  templateUrl: './add-tenant-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class AddTenantDialogComponent {
  /** Vacant units of the picked building. */
  options = input.required<VacantUnitOption[]>();
  /** A message from the page, e.g. "Unit D-203 is no longer vacant." */
  error = input<string | null>(null);
  save = output<AddTenantResult>();
  cancel = output<void>();

  readonly ui = UI;
  readonly steps = STEPS;
  readonly idTypes = ID_TYPES;
  readonly depositModes = DEPOSIT_MODES;
  readonly checklist = DOCUMENT_CHECKLIST;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly floorLabel = floorLabel;

  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';
  readonly lbl = 'mb-1 block text-[10px] font-bold text-gray-700';
  readonly errCls = 'mt-1 text-[11px] text-red-600';

  step = signal(0);
  unitId = signal<number | null>(null);
  showErrors = signal(false);
  private endTouched = false;

  form = signal<Form>(this.blank());
  docs = signal<
    Partial<Record<string, { received: boolean; fileName?: string }>>
  >({});

  picked = computed(
    () => this.options().find((o: any) => o.unit.id === this.unitId()) ?? null,
  );

  private allErrors = computed<Errors>(() => this.validate());
  /** Errors of the step on screen, by field name. */
  errs = computed(() => this.allErrors()[this.step()] ?? {});

  /** Draft needs a unit and the basic tenant details; later steps have working defaults. */
  canDraft = computed(() => this.firstInvalidStep() === -1);

  total = computed(() => {
    const f = this.form();
    return (num(f.monthlyRent) || 0) + (num(f.maintenance) || 0);
  });
  docsReceived = computed(
    () => this.checklist.filter((d) => this.docs()[d.key]?.received).length,
  );
  depositPending = computed(() => {
    const f = this.form();
    return Math.max(
      0,
      (num(f.securityDeposit) || 0) - (num(f.depositReceived) || 0),
    );
  });

  // ---------- inputs ----------

  pickUnit(o: VacantUnitOption) {
    const changed = this.unitId() !== o.unit.id;
    this.unitId.set(o.unit.id);
    if (changed) {
      // Rent and deposit start from the unit's own numbers; the person can change them in steps 4 and 5.
      this.form.update((f) => ({
        ...f,
        monthlyRent: String(o.unit.monthlyRent),
        maintenance: String(o.unit.maintenance),
        securityDeposit: String(o.unit.securityDeposit),
      }));
    }
  }

  onText(key: TextField, e: Event) {
    this.form.update((f) => ({
      ...f,
      [key]: (e.target as HTMLInputElement).value,
    }));
  }

  onIdType(e: Event) {
    this.form.update((f) => ({
      ...f,
      idType: (e.target as HTMLSelectElement).value as IdType,
    }));
  }

  onDepositMode(e: Event) {
    this.form.update((f) => ({
      ...f,
      depositMode: (e.target as HTMLSelectElement).value as DepositMode,
    }));
  }

  onLeaseStart(e: Event) {
    const leaseStart = (e.target as HTMLInputElement).value;
    this.form.update((f) => ({
      ...f,
      leaseStart,
      // Follow the start date until the person picks an end date themselves.
      leaseEnd:
        !this.endTouched && leaseStart
          ? defaultLeaseEnd(leaseStart)
          : f.leaseEnd,
    }));
  }

  onLeaseEnd(e: Event) {
    this.endTouched = true;
    this.form.update((f) => ({
      ...f,
      leaseEnd: (e.target as HTMLInputElement).value,
    }));
  }

  receivedInFull() {
    this.form.update((f) => ({ ...f, depositReceived: f.securityDeposit }));
  }

  toggleDoc(key: string) {
    this.docs.update((d) => ({
      ...d,
      [key]: { ...d[key], received: !d[key]?.received },
    }));
  }

  attach(key: string, e: Event) {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (file)
      this.docs.update((d) => ({
        ...d,
        [key]: { received: true, fileName: file.name },
      }));
  }

  removeFile(key: string) {
    this.docs.update((d) => ({
      ...d,
      [key]: { received: d[key]?.received ?? false },
    }));
  }

  // ---------- navigation ----------

  next() {
    if (this.stepValid(this.step())) {
      this.showErrors.set(false);
      this.step.update((s) => Math.min(s + 1, STEPS.length - 1));
    } else {
      this.showErrors.set(true);
    }
  }

  back() {
    this.showErrors.set(false);
    this.step.update((s) => Math.max(s - 1, 0));
  }

  /** Step pills: always go back, go forward only when everything before it is fine. */
  goTo(i: number) {
    if (i === this.step()) return;
    if (
      i < this.step() ||
      [...Array(i).keys()].every((s) => this.stepValid(s))
    ) {
      this.showErrors.set(false);
      this.step.set(i);
    } else {
      this.showErrors.set(true);
    }
  }

  submit(activate: boolean) {
    const bad = this.firstInvalidStep();
    if (bad !== -1) {
      // Take the person to the first step that needs fixing.
      this.step.set(bad);
      this.showErrors.set(true);
      return;
    }
    this.save.emit({ input: this.toInput(), activate });
  }

  stepValid(i: number): boolean {
    return Object.keys(this.allErrors()[i] ?? {}).length === 0;
  }

  /** Each pill is "done" once the person has moved past it and it is valid. */
  isDone(i: number): boolean {
    return i < this.step() && this.stepValid(i);
  }

  // ---------- internals ----------

  private firstInvalidStep(): number {
    return STEPS.findIndex((_, i) => !this.stepValid(i));
  }

  private blank(): Form {
    const start = todayIso();
    return {
      name: '',
      mobile: '',
      email: '',
      idType: 'Aadhaar',
      idNumber: '',
      worksAt: '',
      occupants: '1',
      leaseStart: start,
      leaseEnd: defaultLeaseEnd(start),
      monthlyRent: '',
      maintenance: '0',
      rentDueDay: '5',
      annualHikePct: '5',
      securityDeposit: '',
      depositReceived: '0',
      depositMode: 'Bank transfer',
      depositDate: start,
    };
  }

  private validate(): Errors {
    const f = this.form();
    const e: Errors = { 0: {}, 1: {}, 2: {}, 3: {}, 4: {}, 5: {} };

    if (!this.unitId())
      e[0]['unit'] = 'Pick the unit this tenant is moving into.';

    if (!f.name.trim()) e[1]['name'] = "Enter the tenant's name.";
    if (!tenDigitMobile(f.mobile))
      e[1]['mobile'] = 'Enter a valid 10-digit mobile number.';
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim()))
      e[1]['email'] = 'Enter a valid email address.';
    const people = num(f.occupants);
    if (!isWhole(people) || people < 1)
      e[1]['occupants'] = 'At least 1 person.';
    if (!f.leaseStart) e[1]['leaseStart'] = 'Pick the lease start date.';
    if (!f.leaseEnd) e[1]['leaseEnd'] = 'Pick the lease end date.';
    else if (f.leaseStart && f.leaseEnd <= f.leaseStart)
      e[1]['leaseEnd'] = 'The lease must end after it starts.';

    const rent = num(f.monthlyRent);
    if (!f.monthlyRent.trim() || !(rent > 0))
      e[3]['monthlyRent'] = 'Enter the monthly rent.';
    const maint = num(f.maintenance);
    if (f.maintenance.trim() && !(maint >= 0))
      e[3]['maintenance'] = 'Enter 0 or more.';
    const day = num(f.rentDueDay);
    if (!isWhole(day) || day < 1 || day > 28)
      e[3]['rentDueDay'] = 'Pick a day from 1 to 28.';
    const hike = num(f.annualHikePct);
    if (f.annualHikePct.trim() && !(hike >= 0 && hike <= 100))
      e[3]['annualHikePct'] = 'Enter 0 to 100.';

    const dep = num(f.securityDeposit);
    const got = num(f.depositReceived);
    if (f.securityDeposit.trim() === '' || !(dep >= 0))
      e[4]['securityDeposit'] = 'Enter the deposit (0 if none).';
    if (!(got >= 0)) e[4]['depositReceived'] = 'Enter 0 or more.';
    else if (got > dep)
      e[4]['depositReceived'] = 'More than the deposit amount.';
    if (got > 0 && !f.depositDate)
      e[4]['depositDate'] = 'Pick the date it was received.';

    return e;
  }

  private toInput(): TenantInput {
    const f = this.form();
    const unit = this.picked()!.unit;
    const received = num(f.depositReceived) || 0;
    const docs = this.docs();

    return {
      buildingId: unit.buildingId,
      unitId: unit.id,
      name: f.name.trim(),
      mobile: tenDigitMobile(f.mobile)!,
      email: f.email.trim() || undefined,
      idType: f.idType,
      idNumber: f.idNumber.trim() || undefined,
      worksAt: f.worksAt.trim() || undefined,
      occupants: num(f.occupants),
      leaseStart: f.leaseStart,
      leaseEnd: f.leaseEnd,
      monthlyRent: num(f.monthlyRent),
      maintenance: num(f.maintenance) || 0,
      rentDueDay: num(f.rentDueDay),
      annualHikePct: num(f.annualHikePct) || 0,
      securityDeposit: num(f.securityDeposit),
      depositReceived: received,
      depositMode: received > 0 ? f.depositMode : undefined,
      depositDate: received > 0 ? f.depositDate : undefined,
      documents: DOCUMENT_CHECKLIST.map((d) => ({
        key: d.key,
        received: !!docs[d.key]?.received,
        fileName: docs[d.key]?.fileName,
      })),
    };
  }
}
