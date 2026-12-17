import { Component, computed, inject, signal } from '@angular/core';
import {
  Meter,
  MeterInput,
  UTILITY_KINDS,
  UtilityBill,
  UtilityKind,
  meterCharge,
} from '../../models/utility.model';
import { BuildingsService } from '../../services/buildings.service';
import { UnitsService } from '../../services/units.service';
import { WorkspaceService } from '../../services/workspace.service';
import { formatInr } from '../../shared/inr.pipe';
import {
  AddMeterDialogComponent,
  MeterBuildingOption,
  MeterUnitOption,
} from './dialogs/add-meter-dialog.component';
import { IconComponent } from '../../icon/icon.component';
import { monthLabel } from '../../shared/dates';
import { recentMonths } from '../../shared/months';
import { UI } from '../../shared/ui';
import { UtilitiesService, errMsg } from '../../services/utilities.service';
import { Observable } from 'rxjs';

interface Row {
  meter: Meter;
  where: string;
  sub: string;
  last: number;
  bill?: UtilityBill;
  draft: string;
  /** Shown while typing a valid reading */
  preview: { units: number; charge: number } | null;
  /** Shown while typing a reading that cannot be billed */
  problem: string | null;
}

@Component({
  selector: 'app-utilities-page',
  standalone: true,
  imports: [AddMeterDialogComponent, IconComponent],
  templateUrl: './utilities-page.component.html',
})
export class UtilitiesPageComponent {
  building_service = inject(BuildingsService);
  units_service = inject(UnitsService);
  utilities_service = inject(UtilitiesService);
  workspace = inject(WorkspaceService);
  readonly ui = UI;
  readonly formatInr = formatInr;
  readonly kinds = UTILITY_KINDS;
  readonly months = recentMonths(12);
  readonly fmt = (n: number) => n.toLocaleString('en-IN');
  month = signal(this.months[0].value);
  tab = signal<UtilityKind>('electricity');
  drafts = signal<Record<number, string>>({});
  dialog = signal(false);
  dialogError = signal<string | null>(null);
  notice = signal<string | null>(null);
  monthText = computed(() => monthLabel(this.month()));
  savingMeter = signal(false);
  makingBill = signal<number | null>(null);

  //computes
  private scopedMeters = computed(() => {
    const id = this.workspace.buildingFilter();
    const list = this.utilities_service.meters();
    return id ? list.filter((m: any) => m.buildingId === id) : list;
  });
  counts = computed(() => ({
    electricity: this.scopedMeters().filter((m) => m.kind === 'electricity')
      .length,
    water: this.scopedMeters().filter((m) => m.kind === 'water').length,
  }));
  private scopedBills = computed(() => {
    const id = this.workspace.buildingFilter();
    return this.utilities_service
      .bills()
      .filter(
        (b: any) => b.month === this.month() && (!id || b.buildingId === id),
      );
  });
  sum = (list: UtilityBill[]) => list.reduce((s, b) => s + b.charge, 0);
  electricityBilled = computed(() =>
    this.sum(this.scopedBills().filter((b) => b.kind === 'electricity')),
  );
  waterBilled = computed(() =>
    this.sum(this.scopedBills().filter((b) => b.kind === 'water')),
  );
  recovered = computed(() =>
    this.sum(this.scopedBills().filter((b) => b.billedTo === 'tenant')),
  );
  ownerCost = computed(() =>
    this.sum(this.scopedBills().filter((b) => b.billedTo === 'owner')),
  );
  rows = computed<Row[]>(() => {
    const month = this.month();
    const kind = this.tab();
    const drafts = this.drafts();
    const unitById = new Map(this.units_service.units().map((u) => [u.id, u]));
    const buildingName = new Map(
      this.building_service.buildings().map((b) => [b.id, b.name]),
    );
    return this.scopedMeters()
      .filter((m) => m.kind === kind)
      .map((meter: any) => {
        const unit = meter.unitId ? unitById.get(meter.unitId) : undefined;
        const building = buildingName.get(meter.buildingId) ?? '-';
        const bill = this.utilities_service.billOf(meter.id, month);
        const last = bill
          ? bill.previousReading
          : this.utilities_service.lastReading(meter, month);
        const draft = drafts[meter.id] ?? '';
        let preview: Row['preview'] = null;
        let problem: string | null = null;
        if (!bill && draft.trim() !== '') {
          const n = Number(draft);
          if (!Number.isFinite(n) || n < 0) problem = 'Enter a number.';
          else if (n < last) problem = 'Below last reading.';
          else
            preview = { units: n - last, charge: meterCharge(meter, n - last) };
        }
        return {
          meter,
          where: unit ? unit.number : 'Common area',
          sub:
            unit?.tenantName && unit.status === 'occupied'
              ? `${building} - ${unit.tenantName}`
              : building,
          last,
          bill,
          draft,
          preview,
          problem,
        };
      })
      .sort((a, b) => {
        const ua = a.meter.unitId ? 1 : 0;
        const ub = b.meter.unitId ? 1 : 0;

        return (
          ua - ub ||
          a.meter.buildingId - b.meter.buildingId ||
          a.meter.id - b.meter.id
        );
      });
  });
  buildingOptions = computed<MeterBuildingOption[]>(() =>
    this.building_service.buildings().map((b) => ({ id: b.id, name: b.name })),
  );
  unitOptions = computed<MeterUnitOption[]>(() =>
    this.units_service
      .units()
      .map((u) => ({
        id: u.id,
        buildingId: u.buildingId,
        number: u.number,
        floorLevel: u.floorLevel,
      }))
      .sort(
        (x, y) =>
          x.floorLevel - y.floorLevel ||
          x.number.localeCompare(y.number, undefined, { numeric: true }),
      ),
  );
  defaultBuildingId = computed(
    () => this.workspace.buildingFilter() ?? this.buildingOptions()[0]?.id ?? 0,
  );

  async ngOnInit() {
    await Promise.all([this.building_service.getBuildings()]);
  }
  onMonth(e: Event) {
    this.month.set((e.target as HTMLSelectElement).value);
    this.drafts.set({});
    this.notice.set(null);
  }
  setTab(kind: UtilityKind) {
    this.tab.set(kind);
    this.notice.set(null);
  }
  tabClass(kind: UtilityKind): string {
    return `-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-semibold transition-colors ${
      this.tab() === kind
        ? 'border-[#a8203d] text-[#a8203d]'
        : 'border-transparent text-gray-500 hover:text-gray-800'
    }`;
  }

  onDraft(meterId: number, e: Event) {
    const value = (e.target as HTMLInputElement).value;
    this.drafts.update((d) => ({ ...d, [meterId]: value }));
  }

  rateText(m: Meter): string {
    return `₹${m.ratePerUnit.toLocaleString('en-IN', { maximumFractionDigits: 2 })}/unit`;
  }

  makeBill(row: Row) {
    if (!row.preview || this.makingBill() !== null) return;

    this.makingBill.set(row.meter.id);

    this.utilities_service
      .makeBill(row.meter.id, this.month(), Number(row.draft))
      .subscribe({
        next: () => {
          this.drafts.update((d) => {
            const { [row.meter.id]: _gone, ...rest } = d;
            return rest;
          });
          this.makingBill.set(null);
        },
        error: (e) => {
          this.makingBill.set(null);
        },
      });
  }
  undo(row: Row) {
    if (!row.bill) return;

    if (
      confirm(
        `Undo the ${this.monthText()} ${row.meter.kind} bill for this meter?`,
      )
    ) {
      this.run(this.utilities_service.undoBill(row.bill.id));
    }
  }

  openAdd() {
    this.dialogError.set(null);
    this.dialog.set(true);
  }

  onAdd(input: MeterInput) {
    if (this.savingMeter()) return;

    this.savingMeter.set(true);
    this.dialogError.set(null);

    this.utilities_service.addMeter(input).subscribe({
      next: () => {
        this.dialog.set(false);
        this.tab.set(input.kind);
        this.savingMeter.set(false);
      },
      error: (e) => {
        this.dialogError.set(errMsg(e));
        this.savingMeter.set(false);
      },
    });
  }

  private run(call: Observable<unknown>, done?: () => void) {
    this.notice.set(null);
    call.subscribe({
      next: () => done?.(),
      error: (e) => this.notice.set(errMsg(e)),
    });
  }
}
