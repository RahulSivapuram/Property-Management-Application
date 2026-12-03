import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Tenant, TenantInput } from '../models/tenant.model';
import { UnitsService } from './units.service';
import { environment } from '../../environment';

const toTenant = (t: any): Tenant => ({
  id: t.id,
  buildingId: t.building_id,
  buildingName: t.building_name,
  unitId: t.unit_id,
  unitNumber: t.unit_number,
  name: t.name,
  mobile: t.mobile,
  email: t.email ?? undefined,
  idType: t.id_type,
  idNumber: t.id_number ?? undefined,
  worksAt: t.works_at ?? undefined,
  occupants: t.occupants,
  leaseStart: t.lease_start,
  leaseEnd: t.lease_end,
  monthlyRent: t.monthly_rent,
  maintenance: t.maintenance_charge,
  rentDueDay: t.rent_due_day,
  annualHikePct: t.annual_hike_pct,
  securityDeposit: t.security_deposit,
  depositReceived: t.deposit_received,
  depositMode: t.deposit_mode ?? undefined,
  depositDate: t.deposit_date ?? undefined,
  documents: t.documents ?? [],
  status: t.status,
  pendingAmount: t.pending_amount,
  createdAt: t.created_at,
  endedOn: t.ended_on ?? undefined,
});

@Injectable({ providedIn: 'root' })
export class TenantsService {
  private http = inject(HttpClient);
  private units_service = inject(UnitsService);
  private base = environment.webserviceurl + 'tenants/';

  readonly tenants = signal<Tenant[]>([]);

  async load() {
    const res = await firstValueFrom(
      this.http.get<any[]>(this.base + 'get_tenants'),
    );
    this.tenants.set(res.map(toTenant));
  }

  private async refresh() {
    await Promise.all([this.load(), this.units_service.load()]);
  }

  async addTenant(i: TenantInput, activate: boolean) {
    await firstValueFrom(
      this.http.post(`${this.base}${i.buildingId}/add_tenant`, {
        unit_id: i.unitId,
        activate,
        name: i.name,
        mobile: i.mobile,
        email: i.email ?? null,
        id_type: i.idType,
        id_number: i.idNumber ?? null,
        works_at: i.worksAt ?? null,
        occupants: i.occupants,
        lease_start: i.leaseStart,
        lease_end: i.leaseEnd,
        monthly_rent: i.monthlyRent,
        maintenance_charge: i.maintenance,
        rent_due_day: i.rentDueDay,
        annual_hike_pct: i.annualHikePct,
        security_deposit: i.securityDeposit,
        deposit_received: i.depositReceived,
        deposit_mode: i.depositMode ?? null,
        deposit_date: i.depositDate ?? null,
        documents: i.documents ?? [],
      }),
    );
    await this.refresh();
  }

  async activate(id: number) {
    await firstValueFrom(this.http.post(`${this.base}${id}/activate`, {}));
    await this.refresh();
  }

  async endLease(id: number) {
    await firstValueFrom(this.http.post(`${this.base}${id}/end_lease`, {}));
    await this.refresh();
  }
}
