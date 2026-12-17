import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Expense, ExpenseInput } from '../models/expense.model';
import { environment } from '../../environment';

const toExpense = (e: any): Expense =>
  ({
    id: e.id,
    code: e.code,
    buildingId: e.building_id,
    date: e.date,
    category: e.category,
    amount: e.amount,
    vendor: e.vendor ?? undefined,
    description: e.description ?? undefined,
    billFileName: e.bill_file_name ?? undefined,
    status: e.status,
    paidOn: e.paid_on ?? undefined,
    paymentMode: e.payment_mode ?? undefined,
    reference: e.reference ?? undefined,
  }) as Expense;

const toApi = (i: ExpenseInput): FormData => {
  const fd = new FormData();
  const add = (k: string, v: unknown) => {
    if (v !== undefined && v !== null && v !== '') fd.append(k, String(v));
  };

  add('building_id', i.buildingId);
  add('expense_date', i.date);
  add('category', i.category);
  add('amount', i.amount);
  add('vendor', i.vendor);
  add('description', i.description);
  add('status', i.status);
  add('paid_on', i.paidOn);
  add('payment_mode', i.paymentMode);
  add('reference', i.reference);

  fd.append('split_to_tenants', String(!!i.splitToTenants));
  fd.append('remove_bill', String(!!i.removeBill));
  if (i.billFile) fd.append('bill', i.billFile);

  return fd;
};

@Injectable({ providedIn: 'root' })
export class ExpensesService {
  private http = inject(HttpClient);
  private base = environment.webserviceurl + 'expenses/';
  readonly expenses = signal<Expense[]>([]);

  async load() {
    const res = await firstValueFrom(
      this.http.get<any[]>(this.base + 'get_expenses'),
    );
    this.expenses.set(res.map(toExpense));
  }

  async addExpense(i: ExpenseInput) {
    await firstValueFrom(this.http.post(this.base + 'add_expense', toApi(i)));
    await this.load();
  }

  async updateExpense(id: number, i: ExpenseInput) {
    await firstValueFrom(this.http.put(`${this.base}${id}`, toApi(i)));
    await this.load();
  }

  async markPaid(id: number) {
    await firstValueFrom(this.http.post(`${this.base}${id}/mark_paid`, {}));
    await this.load();
  }

  getBill(id: number) {
    return this.http.get(`${this.base}${id}/bill`, {
      responseType: 'blob',
    });
  }
}
