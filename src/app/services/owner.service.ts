import { inject, Injectable, signal } from '@angular/core';
import { Owner } from '../models/owner';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment';
import { firstValueFrom } from 'rxjs';
import { NotificationService } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class OwnerService {
  private _owners = signal<Owner[]>([]);
  readonly owners = this._owners;
  notify = inject(NotificationService);

  constructor(private http: HttpClient) {}

  async addOwner(data: any, crole: any) {
    console.log('Owner Service: ', data, crole);

    this.http
      .post(environment.webserviceurl + 'owners/add_owner', data, {
        params: { crole: crole },
      })
      .subscribe((e: any) => {
        this.notify.success('Owner Created Successfully');
      });
  }

  async getOwners(): Promise<Owner[]> {
    return firstValueFrom(
      this.http.get<Owner[]>(`${environment.webserviceurl}owners/get_owners`),
    );
  }
}
