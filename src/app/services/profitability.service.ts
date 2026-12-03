import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environment';
import { BuildingProfit } from '../models/profitability.model';

const toRow = (r: any): BuildingProfit => ({
  buildingId: String(r.building_id),
  name: r.name,
  type: r.type,
  units: r.units,
  occupied: r.occupied,
  raised: r.raised,
  collected: r.collected,
  expenses: r.expenses,
  pending: r.pending,
  vacantRent: r.vacant_rent,
});

@Injectable({ providedIn: 'root' })
export class ProfitabilityService {
  private http = inject(HttpClient);
  private base = environment.webserviceurl + 'profitability/';
  private latest = 0;

  readonly rows = signal<BuildingProfit[]>([]);
  readonly loading = signal(false);

  async load(mode: 'month' | 'year', period: string): Promise<void> {
    const id = ++this.latest;
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.http.get<any[]>(this.base + 'by_building', {
          params: { mode, period },
        }),
      );
      if (id === this.latest) this.rows.set(res.map(toRow));
    } finally {
      if (id === this.latest) this.loading.set(false);
    }
  }
}
