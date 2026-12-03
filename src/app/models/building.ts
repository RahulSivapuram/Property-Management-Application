export type BuildingTheme = 'pink' | 'blue' | 'orange' | 'purple';

export interface Building {
  id: number;
  name: string;
  type: string;
  location: string;
  bldId: string;
  floors: number;
  totalUnits: number;
  occupiedUnits: number;
  occupancy: number;
  managerId: number | null;
  manager: string;
  theme: BuildingTheme;
  amenities?: string[];
}

export type NewBuilding = Pick<
  Building,
  'name' | 'type' | 'location' | 'floors' | 'theme' | 'amenities'
> & { manager: number | null };
