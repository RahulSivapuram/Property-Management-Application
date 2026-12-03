import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TenantsService } from './tenants.service';
import { environment } from '../../environment';
import { DueView, PaymentView, ReceiptView } from '../models/rent.model';

const toView = (d: any): DueView =>
  ({
    due: {
      id: d.id,
      tenantId: d.tenant_id,
      unitId: d.unit_id,
      buildingId: d.building_id,
      month: d.month,
      kind: d.kind,
      dueDate: d.due_date,
      amount: d.amount,
      lastReminderAt: d.last_reminder_at ?? undefined,
      raisedAt: d.raised_at,
    },
    tenantName: d.tenant_name,
    mobile: d.mobile,
    unitNumber: d.unit_number,
    buildingName: d.building_name,
    paid: d.paid,
    balance: d.balance,
    status: d.status,
  }) as DueView;

const toReceipt = (r: any): ReceiptView =>
  ({
    payment: {
      id: r.id,
      dueId: r.due_id,
      tenantId: r.tenant_id,
      unitId: r.unit_id,
      buildingId: r.building_id,
      receiptNo: r.receipt_no,
      amount: r.amount,
      paidOn: r.paid_on,
      mode: r.mode,
      reference: r.reference ?? undefined,
      receiptSentAt: r.receipt_sent_at ?? undefined,
      createdAt: r.created_at,
    },
    tenantName: r.tenant_name,
    mobile: r.mobile,
    unitNumber: r.unit_number,
    buildingName: r.building_name,
    kind: r.kind,
    month: r.month,
    balanceAfter: r.balance_after,
  }) as ReceiptView;

@Injectable({ providedIn: 'root' })
export class RentService {
  private http = inject(HttpClient);
  private tenants_service = inject(TenantsService);
  private base = environment.webserviceurl + 'rentCollection/';

  readonly views = signal<DueView[]>([]);
  readonly receipts = signal<ReceiptView[]>([]);
  readonly payments = signal<PaymentView[]>([]);

  async load() {
    const [d, r, p] = await Promise.all([
      firstValueFrom(this.http.get<any[]>(this.base + 'get_dues')),
      firstValueFrom(this.http.get<any[]>(this.base + 'get_receipts')),
      firstValueFrom(this.http.get<PaymentView[]>(this.base + 'payments')),
    ]);
    this.views.set(d.map(toView));
    this.receipts.set(r.map(toReceipt));
    this.payments.set(p);
  }

  raisePreview(month: string, buildingId: number | null) {
    const have = new Set(
      this.views()
        .filter((v) => v.due.month === month && v.due.kind === 'Rent')
        .map((v) => v.due.tenantId),
    );
    const active = this.tenants_service
      .tenants()
      .filter(
        (t) =>
          t.status === 'active' && (!buildingId || t.buildingId === buildingId),
      );
    const toRaise = active.filter((t) => !have.has(t.id));
    return {
      toRaise,
      skipped: active.length - toRaise.length,
      total: toRaise.reduce((s, t) => s + t.monthlyRent + t.maintenance, 0),
    };
  }

  async raiseRent(
    month: string,
    buildingId: number | null,
  ): Promise<{ created: number }> {
    const res = await firstValueFrom(
      this.http.post<{ created: number }>(this.base + 'raise', {
        month,
        building_id: buildingId,
      }),
    );
    await this.load();
    return res;
  }

  async recordPayment(dueId: number, i: any) {
    const res = await firstValueFrom(
      this.http.post<{ id: number; receipt_no: string }>(
        `${this.base}dues/${dueId}/payments`,
        {
          amount: i.amount,
          paid_on: i.paidOn,
          mode: i.mode,
          reference: i.reference ?? null,
        },
      ),
    );
    await this.load();
    return { id: res.id, receiptNo: res.receipt_no };
  }

  async markReminded(dueId: number) {
    await firstValueFrom(
      this.http.post(`${this.base}dues/${dueId}/remind`, {}),
    );
    await this.load();
  }

  async markReceiptSent(paymentId: number) {
    await firstValueFrom(
      this.http.post(`${this.base}payments/${paymentId}/receipt_sent`, {}),
    );
    await this.load();
  }

  receiptById = (id: number) =>
    this.receipts().find((r) => r.payment.id === id) ?? null;

  async loadReceipt(id: number) {
    const r = await firstValueFrom(
      this.http.get<any>(`${this.base}receipts/${id}`),
    );
    this.receipts.update((l) => [
      ...l.filter((x) => x.payment.id !== id),
      toReceipt(r),
    ]);
  }
}
