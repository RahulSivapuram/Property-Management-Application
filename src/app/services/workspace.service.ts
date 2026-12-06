import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class WorkspaceService {
  readonly buildingFilter = signal<number | null>(0);
}
