import { Unit } from '../models/unit.model';
import { Meter } from '../models/utility.model';

export function generateSampleMeters(buildings: any[], units: Unit[]): Meter[] {
  const meters: Meter[] = [];
  let serial = 1;
  const nextSerial = () => `MTR-${String(serial++).padStart(4, '0')}`;

  buildings.forEach((b, bi) => {
    const prefix =
      b.name
        .split(/\s+/)
        .filter(Boolean)
        .map((w: any) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'XX';

    meters.push({
      id: `m-${b.id}-ca1`,
      buildingId: b.id,
      kind: 'electricity',
      name: `${prefix}-01-CA1`,
      serial: nextSerial(),
      ratePerUnit: 8.5,
      fixedCharge: 1500,
      openingReading: 120000 + ((bi * 7919) % 30000),
    });

    units
      .filter((u) => u.buildingId === b.id)
      .sort(
        (x, y) =>
          x.floorLevel - y.floorLevel ||
          x.number.localeCompare(y.number, undefined, { numeric: true }),
      )
      .forEach((u, i) => {
        meters.push({
          id: `m-${u.id}-e`,
          buildingId: b.id,
          kind: 'electricity',
          name: `${prefix}-${u.number}`,
          serial: nextSerial(),
          unitId: u.id,
          ratePerUnit: 7.5,
          fixedCharge: 150,
          openingReading: 8000 + ((i * 3571 + bi * 997) % 8000),
        });
      });

    meters.push({
      id: `m-${b.id}-w1`,
      buildingId: b.id,
      kind: 'water',
      name: `${prefix}-01-WA1`,
      serial: nextSerial(),
      ratePerUnit: 45,
      fixedCharge: 500,
      openingReading: 6000 + ((bi * 1237) % 4000),
    });
  });

  return meters;
}
