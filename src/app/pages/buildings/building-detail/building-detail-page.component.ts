import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';

import { AddFloorsDialogComponent } from './dialogs/add-floors-dialog.component';
import { AddUnitDialogComponent } from './dialogs/add-unit-dialog.component';
import {
  BulkResult,
  BulkUnitsDialogComponent,
} from './dialogs/bulk-units-dialog.component';
import {
  BuildingChanges,
  EditBuildingDialogComponent,
} from './dialogs/edit-building-dialog.component';
import { IconComponent } from '../../../icon/icon.component';
import {
  floorLabel,
  Unit,
  UnitInput,
  UnitStatus,
} from '../../../models/unit.model';
import {
  BuildingsService,
  THEME_COLORS,
} from '../../../services/buildings.service';
import { UnitsService } from '../../../services/units.service';
import { UI } from '../../../shared/ui';
import { formatInr } from '../../../shared/inr.pipe';
import { NotificationService } from '../../../services/notification.service';

type Dialog = 'edit' | 'floors' | 'unit' | 'bulk' | null;

const TONES = {
  violet: { chip: 'bg-violet-50 text-violet-600', circle: 'bg-violet-50' },
  emerald: { chip: 'bg-emerald-50 text-emerald-600', circle: 'bg-emerald-50' },
  blue: { chip: 'bg-blue-50 text-blue-600', circle: 'bg-blue-50' },
  orange: { chip: 'bg-orange-50 text-orange-600', circle: 'bg-orange-50' },
};

const CHIP_BY_STATUS: Record<UnitStatus, string> = {
  occupied: 'border-emerald-100 bg-emerald-50',
  vacant: 'border-amber-200 bg-amber-50',
  maintenance: 'border-gray-200 bg-gray-100',
};

@Component({
  selector: 'app-building-detail-page',
  standalone: true,
  imports: [
    RouterLink,
    AddFloorsDialogComponent,
    AddUnitDialogComponent,
    BulkUnitsDialogComponent,
    EditBuildingDialogComponent,
    IconComponent,
  ],
  templateUrl: './building-detail-page.component.html',
})
export class BuildingDetailPageComponent {
  private route = inject(ActivatedRoute);
  building_service = inject(BuildingsService);
  units_service = inject(UnitsService);
  notify = inject(NotificationService);

  readonly ui = UI;
  readonly floorLabel = floorLabel;
  readonly month = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  readonly blocks = [
    { size: 'h-16 w-14', windows: Array(6).fill(0) },
    { size: 'h-24 w-16', windows: Array(12).fill(0) },
    { size: 'h-14 w-14', windows: Array(6).fill(0) },
    { size: 'h-20 w-12', windows: Array(8).fill(0) },
  ];

  dialog = signal<Dialog>(null);

  private id = toSignal(
    this.route.paramMap.pipe(map((p) => Number(p.get('id')))),
    { initialValue: 0 },
  );

  building: any = computed(
    () =>
      this.building_service.buildings().find((b) => b.id === this.id()) ?? null,
  );
  themeClasses = computed(
    () => THEME_COLORS[this.building()?.theme ?? ''] || THEME_COLORS['blue'],
  );
  summary = computed(() => this.units_service.summaryOf(this.id()));

  amenitiesText = computed(() => {
    const list = this.building()?.amenities ?? [];
    return list.length ? list.join(', ') : 'No amenities added yet';
  });

  private figures = computed(() => {
    const s = this.summary();
    const f = this.units_service.figuresOf(this.id());
    return {
      expected: s.expectedRent,
      collected: f.collected,
      collectedPct: s.expectedRent
        ? Math.round((f.collected / s.expectedRent) * 100)
        : 0,
      expenses: f.expenses,
      net: f.collected - f.expenses,
      pending: Math.max(0, s.expectedRent - f.collected),
    };
  });

  stats = computed(() => {
    const s = this.summary();
    const f = this.figures();
    const maintenanceNote = s.maintenance
      ? `, ${s.maintenance} under maintenance`
      : '';
    return [
      {
        label: 'Total units',
        value: String(s.units),
        sub: `${s.occupied} occupied, ${s.vacant} vacant${maintenanceNote}`,
        subClass: 'text-gray-400',
        icon: 'Building2',
        ...TONES.violet,
      },
      {
        label: 'Occupancy',
        value: `${s.occupancyPct}%`,
        sub: `${s.vacant} to let`,
        subClass: 'text-gray-400',
        icon: 'Users',
        ...TONES.emerald,
      },
      {
        label: `Rent collected, ${this.month}`,
        value: formatInr(f.collected, true),
        sub: `${f.collectedPct}% of ${formatInr(f.expected, true)}`,
        subClass: 'text-gray-400',
        icon: 'IndianRupee',
        ...TONES.blue,
      },
      {
        label: 'Net income',
        value: formatInr(f.net, true),
        sub: `${formatInr(f.expenses, true)} expenses, ${formatInr(f.pending, true)} pending`,
        subClass: 'text-emerald-600',
        icon: 'TrendingUp',
        ...TONES.orange,
      },
    ];
  });

  floorLevels = computed(() => {
    const set = new Set([
      ...(this.building_service.floors()[this.id()] ?? []).map((f) => f.level),
      ...this.units_service.levelsOf(this.id()),
    ]);
    return [...set].sort((a: any, b: any) => b - a);
  });

  floorRows = computed(() => {
    const units = this.units_service.unitsOf(this.id());
    return this.floorLevels().map((level) => ({
      level,
      units: units
        .filter((u: any) => u.floorLevel === level)
        .sort((a: any, b: any) =>
          a.number.localeCompare(b.number, undefined, { numeric: true }),
        ),
    }));
  });

  levels = computed(() => {
    const set = new Set(this.floorLevels());
    set.add(0);
    return [...set].sort((a: any, b: any) => a - b);
  });

  taken = computed(() => this.units_service.unitNumbersOf(this.id()));

  ngOnInit() {
    this.building_service.getFloors(this.id());
    this.units_service.load(this.id());
  }

  chipClass(u: Unit): string {
    return `flex min-w-[104px] flex-col rounded-lg border px-3 py-1.5 ${CHIP_BY_STATUS[u.status]}`;
  }

  chipSub(u: Unit): string {
    if (u.status === 'occupied') return u.tenantName ?? 'Occupied';
    if (u.status === 'maintenance') return 'Under maintenance';
    return `${u.type} · ${formatInr(u.monthlyRent)}`;
  }

  // ---------- dialog results ----------

  onAddFloors(r: { from: number; to: number }) {
    this.units_service.addFloors(this.id(), r.from, r.to);
    this.notify.success('Floor Added Successfully');
    this.dialog.set(null);
  }

  async onAddUnit(input: UnitInput) {
    console.log('onAddUnit : ', input);

    await this.units_service.addUnit(this.id(), input);
    this.units_service.load(this.id());
    this.building_service.getFloors(this.id());
    this.notify.success('Unit Added Successfully');
    this.dialog.set(null);
  }

  async onBulk(r: BulkResult) {
    await this.units_service.addUnitsBulk(this.id(), r.planned, r.template);
    this.units_service.load(this.id());
    this.building_service.getFloors(this.id());
    this.notify.success('Units Added Successfully');
    this.dialog.set(null);
  }

  async onEdit(changes: BuildingChanges) {
    try {
      await this.building_service.updateBuilding(this.id(), changes);
      this.dialog.set(null);
      await this.building_service.getBuildings();
      this.notify.success('Building updated successfully');
    } catch (e: any) {
      this.notify.error(e?.error?.detail ?? 'Could not update building');
    }
  }
}
