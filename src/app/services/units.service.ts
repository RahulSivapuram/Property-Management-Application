import { Injectable, signal } from '@angular/core';
import {
  PlannedUnit,
  Unit,
  UnitInput,
  UnitTemplate,
} from '../models/unit.model';
import { environment } from '../../environment';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

const toUnit = (u: any): Unit => ({
  id: u.id,
  buildingId: u.building_id,
  buildingName: u.building_name,
  floorLevel: u.floor_number,
  number: u.unit_number,
  type: u.unit_type ?? '',
  monthlyRent: Number(u.monthly_rent ?? 0),
  maintenance: Number(u.maintenance_charge ?? 0),
  status: u.status,
  tenantName: u.tenant_name ?? undefined,
  securityDeposit: Number(u.security_deposit ?? 0),
  furnishing: u.furnishing ?? 'Unfurnished',
  parkingFees: Number(u.parking_fees ?? 0),
  depositMonths: Number(u.deposit_months ?? 2),
});

const toApi = (floorLevel: number, x: any) => ({
  unit_number: x.number,
  floor_number: floorLevel,
  unit_type: x.type,
  monthly_rent: x.monthlyRent ?? 0,
  maintenance_charge: x.maintenance ?? 0,
  parking_fees: x.parkingFees ?? 0,
  deposit_months: x.depositMonths ?? 0,
  security_deposit: Number(x.securityDeposit),
  status: x.status ?? 'vacant',
  furnishing: x.furnishing ?? null,
});

@Injectable({ providedIn: 'root' })
export class UnitsService {
  units = signal<Unit[]>([]);
  private base = environment.webserviceurl;

  constructor(private http: HttpClient) {}

  async load(buildingId?: number) {
    const res = await firstValueFrom(
      this.http.get<any[]>(`${this.base}units/get_units`, {
        params: buildingId ? { building_id: buildingId } : {},
      }),
    );
    const fresh = res.map(toUnit);
    this.units.update((all) =>
      buildingId
        ? [...all.filter((u) => u.buildingId !== buildingId), ...fresh]
        : fresh,
    );
  }

  unitsOf = (id: number) => this.units().filter((u) => u.buildingId === id);
  levelsOf = (id: number) =>
    [...new Set(this.unitsOf(id).map((u) => u.floorLevel))].sort(
      (a, b) => b - a,
    );
  unitNumbersOf = (id: number) =>
    this.unitsOf(id).map((u) => u.number.toLowerCase());

  summaryOf(id: number) {
    const us = this.unitsOf(id);
    const occupied = us.filter((u) => u.status === 'occupied');
    const maintenance = us.filter((u) => u.status === 'maintenance').length;
    return {
      units: us.length,
      occupied: occupied.length,
      vacant: us.length - occupied.length - maintenance,
      maintenance,
      occupancyPct: us.length
        ? Math.round((occupied.length / us.length) * 100)
        : 0,
      expectedRent: occupied.reduce((s, u) => s + u.monthlyRent, 0),
    };
  }

  figuresOf(_id: number) {
    return { collected: 0, expenses: 0 };
  }

  async addUnit(id: number, input: UnitInput) {
    try {
      return firstValueFrom(
        this.http.post(`${this.base}units/${id}/add_units`, {
          units: [toApi(input.floorLevel, input)],
        }),
      );
    } catch (e: any) {
      console.log(JSON.stringify(e.error?.detail));
      console.error('Failed to add unit:', e);
      throw e;
    }
  }

  async addUnitsBulk(id: number, planned: PlannedUnit[], t: UnitTemplate) {
    return firstValueFrom(
      this.http.post(`${this.base}units/${id}/add_units`, {
        units: planned.map((p) =>
          toApi(p.floorLevel, { ...t, number: p.number }),
        ),
      }),
    );
  }

  async updateUnit(id: number, u: Unit) {
    return firstValueFrom(
      this.http.patch(`${this.base}units/${u.buildingId}/units/${id}`, {
        unit_number: u.number,
        unit_type: u.type,
        monthly_rent: u.monthlyRent,
        maintenance_charge: u.maintenance,
        parking_fees: u.parkingFees,
        deposit_months: u.depositMonths,
        status: u.status,
      }),
    );
  }
}
