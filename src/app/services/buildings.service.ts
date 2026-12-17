import { inject, Injectable, signal } from '@angular/core';
import { Building, NewBuilding } from '../models/building';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environment';
import { firstValueFrom } from 'rxjs';
import { BuildingChanges } from '../pages/buildings/building-detail/dialogs/edit-building-dialog.component';

export const THEME_COLORS: Record<string, any> = {
  pink: {
    bg: 'bg-[#ec4899]',
    text: 'text-pink-700',
    shadow: 'shadow-pink-200',
  },
  blue: {
    bg: 'bg-[#3b82f6]',
    text: 'text-blue-700',
    shadow: 'shadow-blue-200',
  },
  teal: {
    bg: 'bg-[#2dd4bf]',
    text: 'text-teal-700',
    shadow: 'shadow-teal-200',
  },
  orange: {
    bg: 'bg-[#f97316]',
    text: 'text-orange-700',
    shadow: 'shadow-orange-200',
  },
  purple: {
    bg: 'bg-[#a855f7]',
    text: 'text-purple-700',
    shadow: 'shadow-purple-200',
  },
};

const toBuilding = (b: any): Building => ({
  id: b.id,
  name: b.name,
  type: b.building_type,
  location: b.location,
  bldId: b.code,
  floors: b.total_floors,
  totalUnits: b.total_units,
  occupiedUnits: b.occupied_units,
  occupancy: Number(b.occupancy_pct),
  managerId: b.manager_id,
  manager: b.manager_name ?? 'Unassigned',
  theme: b.card_color,
  amenities: b.amenities,
});

@Injectable({ providedIn: 'root' })
export class BuildingsService {
  buildings = signal<Building[]>([]);
  floors = signal<
    Record<number, { id: number; level: number; label: string }[]>
  >({});

  constructor(private http: HttpClient) {}

  async getFloors(buildingId: number) {
    const res = await firstValueFrom(
      this.http.get<any[]>(
        `${environment.webserviceurl}buildings/${buildingId}/floors`,
      ),
    );
    this.floors.update((m) => ({
      ...m,
      [buildingId]: res.map((f) => ({
        id: f.id,
        level: f.floor_number,
        label: f.label,
      })),
    }));
  }

  addFloors(buildingId: number, fromFloor: number, toFloor: number) {
    return this.http.post(
      `${environment.webserviceurl}buildings/${buildingId}/floors`,
      {
        from_floor: fromFloor,
        to_floor: toFloor,
      },
    );
  }

  async getBuildings() {
    try {
      const res = await firstValueFrom(
        this.http.get<any>(
          environment.webserviceurl + 'buildings/get_buildings',
        ),
      );

      console.log(res);

      this.buildings.set(res.items.map(toBuilding));
    } catch (error) {
      console.error('Error fetching buildings:', error);
    }
  }

  addBuilding(b: NewBuilding) {
    return this.http.post<any>(
      environment.webserviceurl + 'buildings/add_building',
      {
        name: b.name,
        building_type: b.type.toLowerCase(),
        location: b.location,
        floors: b.floors,
        card_color: b.theme,
        amenities: b.amenities ?? [],
        manager_id: b.manager,
      },
    );
  }

  updateBuilding(id: number, changes: BuildingChanges) {
    return firstValueFrom(
      this.http.put<any>(
        environment.webserviceurl + `buildings/update_building/${id}`,
        {
          name: changes.name,
          building_type: changes.type
            ?.trim()
            .toLowerCase()
            .replace(/\s+/g, '_'),
          location: changes.location,
          manager_id: changes.managerId,
          amenities: changes.amenities,
        },
      ),
    );
  }
}
