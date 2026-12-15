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
  idType: t.id_type,
  idNumber: t.id_number ?? undefined,
  leaseStart: t.lease_start,
  leaseEnd: t.lease_end,
  monthlyRent: t.monthly_rent,
  maintenance: t.maintenance_charge,
  rentDueDay: t.rent_due_day,
  annualHikePct: t.annual_hike_pct,
  securityDeposit: t.security_deposit,
  depositReceived: t.deposit_received,
  depositRefund: t.deposit_refund ?? 0,
  refundPaidOn: t.refund_paid_on ?? undefined,
  refundMode: t.refund_mode ?? undefined,
  refundReference: t.refund_reference ?? undefined,
  depositMode: t.deposit_mode ?? undefined,
  depositDate: t.deposit_date ?? undefined,
  documents: t.documents ?? [],
  status: t.status,
  pendingAmount: t.pending_amount,
  createdAt: t.created_at,
  endedOn: t.ended_on ?? undefined,
  parkingCharge: Number(t.parking_charge ?? 0),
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
    const res = await firstValueFrom(
      this.http.post<{ id: number; status: string }>(
        `${this.base}${i.buildingId}/add_tenant`,
        {
          unit_id: i.unitId,
          activate,
          name: i.name,
          mobile: i.mobile,
          id_type: i.idType,
          id_number: i.idNumber ?? null,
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
        },
      ),
    );
    await this.refresh();
    return res;
  }

  async activate(id: number) {
    await firstValueFrom(this.http.post(`${this.base}${id}/activate`, {}));
    await this.refresh();
  }

  async refundPaid(id: number, p: { mode: string; reference: string | null }) {
    await firstValueFrom(this.http.post(`${this.base}${id}/refund_paid`, p));
    await this.load();
  }

  async getTenant(id: number) {
    const r = await firstValueFrom(
      this.http.get<any>(
        environment.webserviceurl + `tenants/get_tenant/${id}`,
      ),
    );
    return toTenant(r);
  }

  async updateTenant(id: number, c: Partial<TenantInput>) {
    const r = await firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `tenants/${id}/update_tenant`,
        {
          name: c.name,
          mobile: c.mobile,
          id_type: c.idType,
          id_number: c.idNumber,
          lease_start: c.leaseStart,
          lease_end: c.leaseEnd,
          monthly_rent: c.monthlyRent,
          maintenance_charge: c.maintenance,
          rent_due_day: c.rentDueDay,
          annual_hike_pct: c.annualHikePct,
          security_deposit: c.securityDeposit,
          deposit_received: c.depositReceived,
          deposit_mode: c.depositMode,
          deposit_date: c.depositDate,
          parking_charge: c.parkingCharge,
        },
      ),
    );
    return toTenant(r);
  }

  updateDocuments(id: number, documents: TenantInput['documents']) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `tenants/${id}/documents`,
        { documents },
      ),
    );
  }

  setDocumentFlags(
    id: number,
    documents: { key: string; received: boolean }[],
  ) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `tenants/${id}/documents`,
        { documents },
      ),
    );
  }

  uploadDocument(id: number, key: string, file: File) {
    const fd = new FormData();
    fd.append('file', file);
    return firstValueFrom(
      this.http.post<any>(
        environment.webserviceurl + `tenants/${id}/documents/${key}`,
        fd,
      ),
    );
  }

  removeDocumentFile(id: number, key: string) {
    return firstValueFrom(
      this.http.delete<any>(
        environment.webserviceurl + `tenants/${id}/documents/${key}/file`,
      ),
    );
  }

  async openDocument(id: number, key: string) {
    const blob = await firstValueFrom(
      this.http.get(
        environment.webserviceurl + `tenants/${id}/documents/${key}/file`,
        { responseType: 'blob' },
      ),
    );
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }

  async endLease(id: number) {
    const res = await firstValueFrom(
      this.http.post<{ refund: number }>(`${this.base}${id}/end_lease`, {}),
    );
    await this.refresh();
    return res;
  }

  getSettlement(id: number) {
    return firstValueFrom(this.http.get<any>(`${this.base}${id}/settlement`));
  }

  addTenantExpense(
    id: number,
    e: {
      category: string;
      description: string;
      amount: number;
      receipt: File | null;
    },
  ) {
    const fd = new FormData();
    fd.append('category', e.category);
    fd.append('description', e.description);
    fd.append('amount', String(e.amount));
    if (e.receipt) fd.append('file', e.receipt);
    return firstValueFrom(
      this.http.post(`${this.base}${id}/tenantexpenses`, fd),
    );
  }

  payExtra(
    id: number,
    p: { amount: number; mode: string; reference: string | null },
  ) {
    return firstValueFrom(
      this.http.post(`${this.base}${id}/tenant_expense_payments`, p),
    );
  }
}
