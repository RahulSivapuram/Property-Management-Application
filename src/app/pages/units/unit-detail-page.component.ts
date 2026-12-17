import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Unit, UnitStatus, floorLabel } from '../../models/unit.model';
import { UnitsService } from '../../services/units.service';
import { formatInr } from '../../shared/inr.pipe';
import { UI } from '../../shared/ui';
import { UnitReservationComponent } from './unit-reservation.component';

type NumberKey =
  | 'monthlyRent'
  | 'depositMonths'
  | 'parkingFees'
  | 'maintenance';

@Component({
  selector: 'app-unit-detail-page',
  standalone: true,
  imports: [RouterLink, UnitReservationComponent],
  templateUrl: './unit-detail-page.component.html',
})
export class UnitDetailPageComponent implements OnInit {
  units_service = inject(UnitsService);
  private id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  readonly ui = UI;
  readonly floorLabel = floorLabel;
  readonly statuses: UnitStatus[] = ['occupied', 'vacant', 'maintenance'];
  readonly numberFields: { key: NumberKey; label: string }[] = [
    { key: 'monthlyRent', label: 'Rent (₹)' },
    { key: 'depositMonths', label: 'Deposit tenure (months)' },
    { key: 'parkingFees', label: 'Parking fees (₹)' },
    { key: 'maintenance', label: 'Maintenance (₹)' },
  ];
  readonly fld =
    'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 focus:border-[#a8203d] focus:outline-none focus:ring-2 focus:ring-[#a8203d]/20';

  unit = computed(() =>
    this.units_service.units().find((u) => u.id === this.id),
  );
  draft = signal<Unit | null>(null); // non-null while editing
  saving = signal(false);
  error = signal<string | null>(null);

  details = computed(() => {
    const u = this.unit();
    if (!u) return [];
    return [
      { label: 'Type', value: u.type },
      { label: 'Status', value: u.status },
      { label: 'Tenant', value: u.tenantName || '-' },
      { label: 'Rent', value: formatInr(u.monthlyRent) },
      { label: 'Deposit tenure (months)', value: u.depositMonths },
      { label: 'Parking fees', value: formatInr(u.parkingFees) },
      { label: 'Maintenance', value: formatInr(u.maintenance) },
    ];
  });

  ngOnInit() {
    this.units_service.load();
  }

  edit() {
    const u = this.unit();
    if (!u) return;
    this.error.set(null);
    this.draft.set({ ...u });
  }

  set(key: keyof Unit, e: Event) {
    const el = e.target as HTMLInputElement;
    const value = el.type === 'number' ? el.valueAsNumber : el.value;
    this.draft.update((d) => d && { ...d, [key]: value });
  }

  async save() {
    const d = this.draft();
    if (!d) return;
    const invalid =
      !d.number.trim() ||
      this.numberFields.some((f) => !(Number(d[f.key]) >= 0));
    if (invalid) {
      this.error.set('Enter a unit number and amounts of 0 or more.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    try {
      await this.units_service.updateUnit(d.id, d);
      await this.units_service.load();
      this.draft.set(null);
    } catch (e: any) {
      const detail = e.error?.detail;
      this.error.set(
        detail?.[0]?.msg ??
          (typeof detail === 'string' ? detail : 'Could not save the unit.'),
      );
    } finally {
      this.saving.set(false);
    }
  }
}
