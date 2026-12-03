import { Unit } from '../models/unit.model';
import { DOCUMENT_CHECKLIST, Tenant } from '../models/tenant.model';
import { addMonths, defaultLeaseEnd } from '../shared/dates';

/**
 * One active tenant for every occupied unit, so the Tenants page always agrees with the Units page.
 * Everything is deterministic (no randomness) so a refresh gives the same data.
 */

const MOBILE_PREFIX = ['97', '96', '98', '91', '92', '93', '99', '94'];
const mobile = (i: number) =>
  MOBILE_PREFIX[i % MOBILE_PREFIX.length] +
  String((i * 7919 + 1234567) % 100000000).padStart(8, '0');

/** Sunrise Arcade units that owe half of this month's rent, like the design. */
const SUNRISE_HALF_PAID = new Set(['D-204', 'S-01']);

export function generateSampleTenants(units: Unit[]): Tenant[] {
  const tenants: Tenant[] = [];

  units
    .filter((u) => u.status === 'occupied' && u.tenantName)
    .forEach((u, i) => {
      const commercial =
        u.type === 'Office' ||
        u.type === 'Shop' ||
        u.type === 'Showroom' ||
        u.type === 'Warehouse';

      // Commercial leases run 3 years, homes the usual 11 months. Starts are spread over a year or two.
      const leaseStart = commercial
        ? addMonths('2024-01-01', i % 24)
        : addMonths('2026-01-01', i % 9);
      const leaseEnd = commercial
        ? defaultLeaseEnd(leaseStart, 36)
        : defaultLeaseEnd(leaseStart, 11);

      const monthly = u.monthlyRent + u.maintenance;
      const halfPaid =
        u.buildingId === 1 ? SUNRISE_HALF_PAID.has(u.number) : i % 7 === 3;

      tenants.push({
        id: `t-${u.id}`,
        buildingId: u.buildingId,
        unitId: u.id,
        name: u.tenantName!,
        mobile: mobile(i),
        idType: commercial ? 'GST number' : 'Aadhaar',
        occupants: commercial ? 4 : 3,
        leaseStart,
        leaseEnd,
        monthlyRent: u.monthlyRent,
        maintenance: u.maintenance,
        rentDueDay: 5,
        annualHikePct: 5,
        securityDeposit: u.securityDeposit,
        depositReceived: u.securityDeposit,
        depositMode: 'Bank transfer',
        depositDate: leaseStart,
        documents: DOCUMENT_CHECKLIST.map((d) => ({
          key: d.key,
          received: true,
        })),
        status: 'active',
        pendingAmount: halfPaid ? Math.round(monthly / 2) : 0,
        createdAt: leaseStart,
      });
    });

  return tenants;
}
