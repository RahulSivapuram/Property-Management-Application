import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TenantsService } from './tenants.service';
import { environment } from '../../environment';
import {
  DueView,
  PaymentInput,
  PaymentView,
  ReceiptView,
} from '../models/rent.model';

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
      rentAmount: d.rent_amount ?? 0,
      maintenanceAmount: d.maintenance_amount ?? 0,
      parkingAmount: d.parking_amount ?? 0,
      utilityAmount: d.utility_amount ?? 0,
      depositPending: d.deposit_pending ?? 0,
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

  async recordPayment(dueId: number, input: PaymentInput, receipt?: File) {
    const formData = new FormData();

    formData.append('amount', String(input.amount));
    formData.append('paid_on', input.paidOn);
    formData.append('mode', input.mode);

    if (input.reference) {
      formData.append('reference', input.reference);
    }

    if (input.note) {
      formData.append('note', input.note);
    }

    if (receipt) {
      formData.append('receipt', receipt);
    }

    return firstValueFrom(
      this.http.post<{
        id: number;
        receipt_no: string;
        receipt_file_name?: string;
        has_receipt: boolean;
      }>(`${this.base}dues/${dueId}/payments`, formData),
    );
  }

  async openPaymentReceipt(rentdueid: number) {
    // console.log(this.payments(), 'openPaymentReceipt');

    let paymentId: any = this.payments().filter(
      (e: any) => e.due_id == rentdueid,
    )[0].id;

    const blob = await firstValueFrom(
      this.http.get(`${this.base}payments/${paymentId}/receipt`, {
        responseType: 'blob',
      }),
    );

    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');

    setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
