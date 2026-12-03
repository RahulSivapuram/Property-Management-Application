import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environment';

export type ReportKind = 'pnl' | 'rent' | 'dues' | 'expenses';
export interface ReportData {
  title: string;
  columns: {
    key: string;
    label: string;
    type: 'text' | 'inr' | 'pct' | 'date' | 'num';
  }[];
  rows: Record<string, any>[];
  totals: Record<string, any>;
}

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private http = inject(HttpClient);

  get(kind: ReportKind, from: string, to: string, buildingId: number | null) {
    const params: any = { date_from: from, date_to: to };
    if (buildingId) params.building_id = buildingId;
    return firstValueFrom(
      this.http.get<ReportData>(`${environment.webserviceurl}reports/${kind}`, {
        params,
      }),
    );
  }
}
