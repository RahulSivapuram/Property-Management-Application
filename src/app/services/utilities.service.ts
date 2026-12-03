import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Meter, MeterInput, UtilityBill } from '../models/utility.model';
import { environment } from '../../environment';

export function errMsg(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    const d = e.error?.detail;
    if (typeof d === 'string') return d;
    if (Array.isArray(d) && d[0]?.msg) return d[0].msg;
  }
  return e instanceof Error ? e.message : 'Something went wrong.';
}

@Injectable({ providedIn: 'root' })
export class UtilitiesService {
  private http = inject(HttpClient);
  meters = signal<Meter[]>([]);
  private base = environment.webserviceurl;
  bills = signal<UtilityBill[]>([]);

  constructor() {
    this.load();
  }

  load() {
    this.http
      .get<Meter[]>(`${this.base}utilities/meters`)
      .subscribe((m) => this.meters.set(m));
    this.http
      .get<UtilityBill[]>(`${this.base}utilities/bills`)
      .subscribe((b) => this.bills.set(b));
  }

  billOf(meterId: number, month: string): UtilityBill | undefined {
    return this.bills().find((b) => b.meterId === meterId && b.month === month);
  }

  lastReading(meter: Meter, month: string): number {
    const prior = this.bills()
      .filter((b) => b.meterId === meter.id && b.month < month)
      .sort((a, b) => b.month.localeCompare(a.month))[0];
    return prior ? prior.currentReading : ((meter as any).openingReading ?? 0);
  }

  addMeter(input: MeterInput): Observable<Meter> {
    const body = { ...input, unitId: input.unitId ?? null };
    return this.http
      .post<Meter>(`${this.base}utilities/meters`, body)
      .pipe(tap((m) => this.meters.update((l) => [...l, m])));
  }

  makeBill(
    meterId: number,
    month: string,
    reading: number,
  ): Observable<UtilityBill> {
    return this.http
      .post<UtilityBill>(`${this.base}utilities/meters/${meterId}/bills`, {
        month,
        reading,
      })
      .pipe(tap((b) => this.bills.update((l) => [...l, b])));
  }

  undoBill(billId: number): Observable<void> {
    return this.http
      .delete<void>(`${this.base}utilities/bills/${billId}`)
      .pipe(
        tap(() => this.bills.update((l) => l.filter((b) => b.id !== billId))),
      );
  }
}
