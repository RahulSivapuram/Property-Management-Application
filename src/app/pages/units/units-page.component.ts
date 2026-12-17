import { Component, computed, inject, signal } from '@angular/core';
import {
  Unit,
  UnitInput,
  UnitStatus,
  floorLabel,
} from '../../models/unit.model';
import { BuildingsService } from '../../services/buildings.service';
import { UnitsService } from '../../services/units.service';
import { WorkspaceService } from '../../services/workspace.service';
import { formatInr } from '../../shared/inr.pipe';
import { UI } from '../../shared/ui';
import {
  BulkResult,
  BulkUnitsDialogComponent,
} from '../buildings/building-detail/dialogs/bulk-units-dialog.component';
import { AddUnitDialogComponent } from '../buildings/building-detail/dialogs/add-unit-dialog.component';
import { IconComponent } from '../../icon/icon.component';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environment';
import { HttpClient } from '@angular/common/http';

type StatusFilter = 'all' | UnitStatus;

const STATUS_PILL: Record<UnitStatus, { label: string; cls: string }> = {
  occupied: { label: 'Occupied', cls: 'bg-emerald-50 text-emerald-600' },
  vacant: { label: 'Vacant', cls: 'bg-amber-50 text-amber-600' },
  maintenance: { label: 'Maintenance', cls: 'bg-gray-100 text-gray-500' },
};

@Component({
  selector: 'app-units-page',
  standalone: true,
  imports: [
    AddUnitDialogComponent,
    BulkUnitsDialogComponent,
    IconComponent,
    RouterLink,
  ],
  templateUrl: './units-page.component.html',
})
export class UnitsPageComponent {
  building_service = inject(BuildingsService);
  units_service = inject(UnitsService);
  workspace = inject(WorkspaceService);
  router = inject(Router);
  http = inject(HttpClient);
  readonly ui = UI;
  readonly floorLabel = floorLabel;
  readonly formatInr = formatInr;
  readonly pill = STATUS_PILL;
  readonly filters: { value: StatusFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'occupied', label: 'Occupied' },
    { value: 'vacant', label: 'Vacant' },
    { value: 'maintenance', label: 'Maintenance' },
  ];
  readonly headers = [
    { label: 'Unit', align: 'text-left' },
    { label: 'Building', align: 'text-left' },
    { label: 'Type', align: 'text-left' },
    { label: 'Rent', align: 'text-right' },
    { label: 'Deposit Tenure', align: 'text-right' },
    { label: 'Parking Fees', align: 'text-right' },
    { label: 'Maint.', align: 'text-right' },
    { label: 'Tenant', align: 'text-left' },
    { label: 'Status', align: 'text-left' },
  ];

  reserved = signal(new Set<number>());
  query = signal('');
  status = signal<StatusFilter>('all');
  dialog = signal<'unit' | 'bulk' | null>(null);

  selectedBuilding = computed(() => {
    const id = this.workspace.buildingFilter();
    return id
      ? (this.building_service.buildings().find((b) => b.id === id) ?? null)
      : null;
  });

  private scoped = computed(() => {
    const id = this.workspace.buildingFilter();
    const units = this.units_service.units();
    return id ? units.filter((u) => u.buildingId === id) : units;
  });

  counts = computed(() => {
    const list = this.scoped();
    return {
      total: list.length,
      occupied: list.filter((u) => u.status === 'occupied').length,
      vacant: list.filter((u) => u.status === 'vacant').length,
      maintenance: list.filter((u) => u.status === 'maintenance').length,
    };
  });
  subtitle = computed(() => {
    const c = this.counts();
    const m = c.maintenance ? `, ${c.maintenance} under maintenance` : '';
    return `${c.total} units: ${c.occupied} occupied, ${c.vacant} vacant${m}.`;
  });

  rows = computed(() => {
    const status = this.status();
    const q = this.query().trim().toLowerCase();
    return this.scoped()
      .filter((u) => status === 'all' || u.status === status)
      .filter((u) => !q || this.haystack(u).includes(q))
      .map((u) => ({ unit: u, building: u.buildingName || '-' }))
      .sort(
        (a, b) =>
          a.building.localeCompare(b.building) ||
          a.unit.floorLevel - b.unit.floorLevel ||
          a.unit.number.localeCompare(b.unit.number, undefined, {
            numeric: true,
          }),
      );
  });

  // levels = computed(() => {
  //   const id = this.workspace.buildingFilter();
  //   const set = new Set(id ? this.units_service.levelsOf(id) : []);
  //   set.add(0);
  //   return [...set].sort((a, b) => a - b);
  // });

  levels = computed(() => {
    const id = this.workspace.buildingFilter();

    if (!id) return [];

    const floors = this.building_service.floors()[id] ?? [];

    return floors.map((f) => f.level).sort((a, b) => a - b);
  });

  taken = computed(() => {
    const id = this.workspace.buildingFilter();
    return id ? this.units_service.unitNumbersOf(id) : [];
  });

  savingUnit = signal(false);

  ngOnInit() {
    this.http
      .get<number[]>(`${environment.webserviceurl}reservations/active`)
      .subscribe((ids) => this.reserved.set(new Set(ids)));
    if (!this.building_service.buildings().length)
      this.building_service.getBuildings();
    this.units_service.load();
  }

  badge(u: Unit) {
    return u.status === 'vacant' && this.reserved().has(u.id)
      ? { label: 'Reserved', cls: 'bg-sky-50 text-sky-700' }
      : STATUS_PILL[u.status];
  }

  onSearch(e: Event) {
    this.query.set((e.target as HTMLInputElement).value);
  }

  tabClass(value: StatusFilter): string {
    return `rounded-md px-3 py-1.5 text-[11px] font-semibold transition-colors ${
      this.status() === value
        ? 'bg-white text-gray-900 shadow-sm'
        : 'text-gray-500 hover:text-gray-800'
    }`;
  }

  private async run(fn: () => Promise<unknown>) {
    this.savingUnit.set(true);

    try {
      await fn();
      await Promise.all([
        this.units_service.load(),
        this.building_service.getBuildings(),
      ]);
      this.dialog.set(null);
    } catch (e: any) {
      alert(
        e.error?.detail?.[0]?.msg ?? e.error?.detail ?? 'Could not save units',
      );
    } finally {
      this.savingUnit.set(false);
    }
  }

  async onAddUnit(input: UnitInput) {
    const id = this.workspace.buildingFilter();
    if (id) await this.run(() => this.units_service.addUnit(id, input));
  }

  async onBulk(r: BulkResult) {
    const id = this.workspace.buildingFilter();
    if (id)
      await this.run(() =>
        this.units_service.addUnitsBulk(id, r.planned, r.template),
      );
  }

  private haystack(u: Unit): string {
    return [u.number, u.tenantName, u.type]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
  }

  async openDialog(type: 'unit' | 'bulk') {
    const id = this.workspace.buildingFilter();

    if (!id) return;

    try {
      await this.building_service.getFloors(id);
      this.dialog.set(type);
    } catch (error) {
      alert('Could not load building floors');
    }
  }
}
