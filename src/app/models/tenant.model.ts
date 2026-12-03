export type TenantStatus = 'draft' | 'active' | 'ended';

export const ID_TYPES = [
  'Aadhaar',
  'PAN',
  'Passport',
  'Driving licence',
  'Voter ID',
  'GST number',
  'Company registration',
] as const;
export type IdType = (typeof ID_TYPES)[number];

export const DEPOSIT_MODES = [
  'Bank transfer',
  'UPI',
  'Cash',
  'Cheque',
] as const;
export type DepositMode = (typeof DEPOSIT_MODES)[number];

export const DOCUMENT_CHECKLIST = [
  {
    key: 'id-proof',
    label: 'ID proof',
    hint: 'Aadhaar, PAN, passport or driving licence',
  },
  {
    key: 'address-proof',
    label: 'Address proof',
    hint: 'Current address of the tenant',
  },
  { key: 'photo', label: 'Passport-size photo', hint: 'One recent photo' },
  {
    key: 'agreement',
    label: 'Signed rent agreement',
    hint: 'Signed by both sides, stamp duty paid',
  },
  {
    key: 'police',
    label: 'Police verification',
    hint: 'Form submitted to the local police station',
  },
  {
    key: 'company',
    label: 'Company papers',
    hint: 'GST or registration certificate, for companies',
  },
] as const;

export interface TenantDocument {
  key: string;
  received: boolean;
  fileName?: string;
}

export interface Tenant {
  id: number;
  buildingId: number;
  unitId: number;
  name: string;
  mobile: string;
  email?: string;
  idType: IdType;
  idNumber?: string;
  worksAt?: string;
  occupants: number;
  unitNumber: string;
  buildingName: string;
  leaseStart: string;
  leaseEnd: string;

  monthlyRent: number;
  maintenance: number;
  rentDueDay: number;
  annualHikePct: number;

  securityDeposit: number;
  depositReceived: number;
  depositMode?: DepositMode;
  depositDate?: string;

  documents: TenantDocument[];

  status: TenantStatus;
  endedOn?: string;
  pendingAmount: number;
  createdAt: string;
}

export type TenantInput = Omit<
  Tenant,
  | 'id'
  | 'status'
  | 'pendingAmount'
  | 'createdAt'
  | 'endedOn'
  | 'unitNumber'
  | 'buildingName'
>;

export function tenantMonthlyTotal(
  t: Pick<Tenant, 'monthlyRent' | 'maintenance'>,
): number {
  return t.monthlyRent + t.maintenance;
}

export function initials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .split(/\s+/)
    .filter(Boolean);
  return (
    words
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '?'
  );
}

const AVATAR_COLORS = [
  'bg-blue-600',
  'bg-red-500',
  'bg-pink-600',
  'bg-orange-500',
  'bg-violet-600',
  'bg-teal-600',
  'bg-indigo-600',
  'bg-amber-600',
];

export function avatarClass(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
