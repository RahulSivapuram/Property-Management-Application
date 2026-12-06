import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environment';

export interface OutstandingItem {
  tenant: string;
  unit: string;
  building: string;
  month: string;
  amount: number;
}
export interface BuildingPnl {
  id: number;
  name: string;
  collected: number;
  expenses: number;
  net: number;
  marginPct: number;
  pending: number;
}
export interface ClosingReport {
  month: string;
  status: 'open' | 'closed';
  canClose: boolean;
  closedAt: string | null;
  closedBy: string | null;
  reopenReason: string | null;
  checks: {
    rent: { dues: number; due: number; collected: number; ok: boolean };
    expenses: { count: number; total: number; unpaid: number; ok: boolean };
    reconciled: {
      receipts: number;
      total: number;
      mismatches: number;
      ok: boolean;
    };
    outstanding: {
      count: number;
      total: number;
      ok: boolean;
      items: OutstandingItem[];
    };
  };
  owner: {
    collected: number;
    expenses: number;
    net: number;
    marginPct: number;
    occupancyPct: number;
  };
  buildings: BuildingPnl[];
}

@Injectable({ providedIn: 'root' })
export class ClosingService {
  private http = inject(HttpClient);
  private base = environment.webserviceurl;

  get(month: string): Observable<ClosingReport> {
    return this.http.get<ClosingReport>(`${this.base}closing/${month}`);
  }
  close(month: string): Observable<ClosingReport> {
    return this.http.post<ClosingReport>(
      `${this.base}closing/${month}/close`,
      {},
    );
  }
  reopen(month: string, reason: string): Observable<ClosingReport> {
    return this.http.post<ClosingReport>(
      `${this.base}closing/${month}/reopen`,
      { reason },
    );
  }
}
