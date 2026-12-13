import { NumberValueAccessor } from '@angular/forms';

export type UtilityKind = 'electricity' | 'water';

export const UTILITY_KINDS: { value: UtilityKind; label: string }[] = [
  { value: 'electricity', label: 'Electricity' },
  { value: 'water', label: 'Water' },
];

export interface Meter {
  id: number;
  buildingId: number;
  kind: UtilityKind;
  name: string;
  serial: string;
  unitId?: number;
  ratePerUnit: number;
  fixedCharge: number;
  openingReading: number;
}

export type MeterInput = Omit<Meter, 'id'>;

export interface UtilityBill {
  id: number;
  meterId: number;
  buildingId: number;
  kind: UtilityKind;
  month: string;
  previousReading: number;
  currentReading: number;
  units: number;
  charge: number;
  billedTo: 'tenant' | 'owner';
  tenantName?: string;
  expenseId?: string;
  billedOn: string;
}

export function meterCharge(
  m: Pick<Meter, 'ratePerUnit' | 'fixedCharge'>,
  units: number,
): number {
  if (units === 0) {
    return m.fixedCharge;
  }

  return units * m.ratePerUnit;
}
