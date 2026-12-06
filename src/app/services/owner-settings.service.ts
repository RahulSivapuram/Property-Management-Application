import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../environment';
import { OwnerSettings } from '../models/owner-settings.model';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs';

const API = environment.webserviceurl;

const fromApi = (a: any): OwnerSettings => ({
  name: a.name,
  legalName: a.legal_name ?? '',
  contactPerson: a.contact_person ?? '',
  phone: a.phone ?? '',
  email: a.email ?? '',
  gstin: a.gstin ?? '',
  pan: a.pan ?? '',
  address: a.address ?? '',
  city: a.city ?? '',
  dueDay: a.rent_due_day,
  lateFee: Number(a.late_fee),
  upiId: a.upi_id ?? '',
  whatsapp: a.whatsapp_number ?? '',
  brand: a.theme,
});
const n = (s: string) => s.trim() || null;
const toApi = (s: OwnerSettings) => ({
  name: s.name,
  legal_name: n(s.legalName),
  contact_person: n(s.contactPerson),
  phone: n(s.phone),
  email: n(s.email),
  gstin: n(s.gstin),
  pan: n(s.pan),
  address: n(s.address),
  city: n(s.city),
  rent_due_day: s.dueDay,
  late_fee: s.lateFee,
  upi_id: n(s.upiId),
  whatsapp_number: n(s.whatsapp),
  theme: s.brand,
});

@Injectable({ providedIn: 'root' })
export class OwnerSettingsService {
  private http = inject(HttpClient);
  readonly settings = signal<OwnerSettings | null>(null);

  load() {
    return this.http.get<any>(`${API}owners/me`).pipe(
      map(fromApi),
      tap((s) => {
        console.log(s);

        this.settings.set(s);
      }),
    );
  }
  save(s: OwnerSettings) {
    return this.http.put<any>(`${API}owners/me`, toApi(s)).pipe(
      map(fromApi),
      tap((v) => this.settings.set(v)),
    );
  }
  changePassword(current: string, next: string) {
    return this.http.post(`${API}auth/change-password`, {
      current_password: current,
      new_password: next,
    });
  }
}
