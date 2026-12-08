export type UnitStatus = 'vacant' | 'occupied' | 'maintenance';

export const UNIT_TYPES = [
  '1 RK',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  'Studio',
  'Shop',
  'Office',
  'Showroom',
  'Warehouse',
] as const;
export type UnitType = (typeof UNIT_TYPES)[number];

export const FURNISHINGS = [
  'Unfurnished',
  'Semi-furnished',
  'Furnished',
] as const;
export type Furnishing = (typeof FURNISHINGS)[number];

export interface Floor {
  id: number;
  buildingId: number;
  level: number;
}

export interface Unit {
  id: number;
  buildingId: number;
  buildingName: string;
  floorLevel: number;
  number: string;
  type: string;
  monthlyRent: number;
  maintenance: number;
  status: UnitStatus;
  tenantName?: string;
  securityDeposit: number;
  furnishing: string;
  parkingFees: number;
  depositMonths: number;
}

export type UnitInput = Omit<
  Unit,
  'id' | 'buildingId' | 'buildingName' | 'tenantName'
>;

export type UnitTemplate = Pick<
  Unit,
  | 'type'
  | 'monthlyRent'
  | 'maintenance'
  | 'securityDeposit'
  | 'furnishing'
  | 'parkingFees'
  | 'depositMonths'
>;

export interface UnitSummary {
  floors: number;
  units: number;
  occupied: number;
  vacant: number;
  maintenance: number;
  occupancyPct: number;
  expectedRent: number;
}

export interface MonthlyFigures {
  collected: number;
  expenses: number;
}

export function floorLabel(level: number): string {
  if (level === 0) return 'Ground floor';
  if (level < 0) return `Basement ${Math.abs(level)}`;
  return `Floor ${level}`;
}

export type NumberingMode = 'sequential' | 'byFloor';

export interface PlannedUnit {
  number: string;
  floorLevel: number;
}

export function planUnits(o: {
  mode: NumberingMode;
  prefix: string;
  start: number;
  count: number;
  firstFloor: number;
  perFloor: number | null;
}): PlannedUnit[] {
  const per = o.perFloor && o.perFloor > 0 ? o.perFloor : o.count;
  const hundreds = Math.floor(o.start / 100);
  const first = o.start % 100;
  return Array.from({ length: o.count }, (_, i) => {
    const k = Math.floor(i / per); // floor offset
    const j = i % per; // position on floor
    const n =
      o.mode === 'byFloor' ? (hundreds + k) * 100 + first + j : o.start + i;
    return { number: o.prefix + n, floorLevel: o.firstFloor + k };
  });
}

export function describeRange(p: PlannedUnit[]): string {
  if (!p.length) return '';
  return p.length === 1
    ? p[0].number
    : `${p[0].number} to ${p[p.length - 1].number}`;
}
