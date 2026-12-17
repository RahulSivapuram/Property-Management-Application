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
import { formatDate, todayIso } from '../../../shared/dates';
import { tenDigitMobile } from '../../../shared/whatsapp';

export interface VacantUnitOption {
  unit: Unit;
  building: string;
}

export interface AddTenantResult {
  input: TenantInput;
  activate: boolean;
  files: Record<string, File>;
  depositReceipt?: File;
}

interface Form {
  name: string;
  mobile: string;
  idType: IdType;
  idNumber: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRent: string;
  maintenance: string;
  rentDueDay: string;
  securityDeposit: string;
  depositReceived: string;
  depositMode: DepositMode;
  depositDate: string;
  parkingCharge: string;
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
const MIN_MONTHS = 3;

@Component({
  selector: 'app-add-tenant-dialog',
  standalone: true,
  templateUrl: './add-tenant-dialog.component.html',
  host: { '(document:keydown.escape)': 'cancel.emit()' },
})
export class AddTenantDialogComponent {
  options = input.required<VacantUnitOption[]>();
  error = input<string | null>(null);
  save = output<AddTenantResult>();
  cancel = output<void>();
  private files: Record<string, File> = {};

  readonly ui = UI;
  readonly steps = STEPS;
  readonly idTypes = ID_TYPES;
  readonly depositModes = DEPOSIT_MODES;
  readonly checklist = DOCUMENT_CHECKLIST;
  readonly formatInr = formatInr;
  readonly formatDate = formatDate;
  readonly floorLabel = floorLabel;

  saving = input(false);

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
  errs = computed(() => this.allErrors()[this.step()] ?? {});

  canDraft = computed(() => this.firstInvalidStep() === -1);

  total = computed(() => {
    const f = this.form();
    return (
      (num(f.monthlyRent) || 0) +
      (num(f.maintenance) || 0) +
      (num(f.parkingCharge) || 0)
    );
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

  depositReceiptFile: File | null = null;

  depositFullyReceived = computed(() => {
    const f = this.form();

    const deposit = num(f.securityDeposit) || 0;
    const received = num(f.depositReceived) || 0;

    return deposit > 0 && received >= deposit;
  });

  // ---------- inputs ----------

  pickUnit(o: VacantUnitOption) {
    const changed = this.unitId() !== o.unit.id;
    this.unitId.set(o.unit.id);
    if (changed) {
      this.form.update((f) => ({
        ...f,
        monthlyRent: String(o.unit.monthlyRent),
        maintenance: String(o.unit.maintenance),
        securityDeposit: String(
          Math.max(
            o.unit.securityDeposit ?? 0,
            o.unit.monthlyRent * MIN_MONTHS,
          ),
        ),
        parkingCharge: String(o.unit.parkingFees ?? 0),
      }));

      console.log('pickUnit :', this.form());
    }
  }

  onText(key: TextField, e: Event) {
    const value = (e.target as HTMLInputElement).value;
    this.form.update((f) => ({
      ...f,
      [key]: value,
      ...(key === 'monthlyRent'
        ? { securityDeposit: String((num(value) || 0) * MIN_MONTHS) }
        : {}),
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
      leaseEnd:
        !this.endTouched && leaseStart
          ? this.addMonths(leaseStart, MIN_MONTHS)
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

  // -------------------------------

  attach(key: string, e: Event) {
    const el = e.target as HTMLInputElement;
    const file = el.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      el.value = '';
      return;
    }
    this.files[key] = file;
    this.docs.update((d) => ({
      ...d,
      [key]: { received: true, fileName: file.name },
    }));
  }

  removeFile(key: string) {
    delete this.files[key];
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
    if (this.saving()) return;

    const bad = this.firstInvalidStep();

    if (bad !== -1) {
      this.step.set(bad);
      this.showErrors.set(true);
      return;
    }

    this.save.emit({
      input: this.toInput(),
      activate,
      files: this.files,
      depositReceipt: this.depositFullyReceived()
        ? (this.depositReceiptFile ?? undefined)
        : undefined,
    });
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
      idType: 'Aadhaar',
      idNumber: '',
      leaseStart: start,
      leaseEnd: this.addMonths(start, MIN_MONTHS),
      monthlyRent: '',
      maintenance: '0',
      rentDueDay: '5',
      securityDeposit: '',
      depositReceived: '0',
      depositMode: 'Bank transfer',
      depositDate: start,
      parkingCharge: '0',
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

    if (!f.leaseStart) e[1]['leaseStart'] = 'Pick the lease start date.';
    if (!f.leaseEnd) e[1]['leaseEnd'] = 'Pick the lease end date.';
    else if (
      f.leaseStart &&
      f.leaseEnd < this.addMonths(f.leaseStart, MIN_MONTHS)
    )
      e[1]['leaseEnd'] = 'The lease must be at least 3 months.';

    const rent = num(f.monthlyRent);
    if (f.parkingCharge.trim() && !(num(f.parkingCharge) >= 0))
      e[3]['parkingCharge'] = 'Enter 0 or more.';
    if (!f.monthlyRent.trim() || !(rent > 0))
      e[3]['monthlyRent'] = 'Enter the monthly rent.';
    const maint = num(f.maintenance);
    if (f.maintenance.trim() && !(maint >= 0))
      e[3]['maintenance'] = 'Enter 0 or more.';
    const day = num(f.rentDueDay);
    if (!isWhole(day) || day < 1 || day > 28)
      e[3]['rentDueDay'] = 'Pick a day from 1 to 28.';

    const dep = num(f.securityDeposit);
    const got = num(f.depositReceived);
    // if (f.securityDeposit.trim() === '' || !(dep >= 0))
    //   e[4]['securityDeposit'] = 'Enter the deposit (0 if none).';

    if (!(dep > 0) || dep < rent * MIN_MONTHS)
      e[4]['securityDeposit'] = "Deposit must be at least 3 months' rent.";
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
      idType: f.idType,
      idNumber: f.idNumber.trim() || undefined,
      leaseStart: f.leaseStart,
      leaseEnd: f.leaseEnd,
      monthlyRent: num(f.monthlyRent),
      maintenance: num(f.maintenance) || 0,
      rentDueDay: num(f.rentDueDay),
      securityDeposit: num(f.securityDeposit),
      depositReceived: received,
      depositMode: received > 0 ? f.depositMode : undefined,
      depositDate: received > 0 ? f.depositDate : undefined,
      parkingCharge: num(f.parkingCharge) || 0,
      documents: DOCUMENT_CHECKLIST.map((d) => ({
        key: d.key,
        received: !!docs[d.key]?.received,
        fileName: docs[d.key]?.fileName,
      })),
    };
  }

  attachDepositReceipt(e: Event) {
    const el = e.target as HTMLInputElement;
    const file = el.files?.[0];

    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];

    if (!allowedTypes.includes(file.type)) {
      el.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      el.value = '';
      return;
    }

    this.depositReceiptFile = file;
  }

  removeDepositReceipt() {
    this.depositReceiptFile = null;
  }

  addMonths(iso: string, months: number): string {
    const [y, m, d] = iso.split('-').map(Number);
    const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay)))
      .toISOString()
      .slice(0, 10);
  }
}
