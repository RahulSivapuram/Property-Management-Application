export interface BrandPreset { id: string; name: string; a: string; b: string }

/** Two-colour looks: a is the menu, b the accent. */
export const BRAND_PRESETS: BrandPreset[] = [
  { id: 'crimson', name: 'Crimson', a: '#a8203d', b: '#f59e0b' },
  { id: 'green', name: 'Court Green', a: '#166534', b: '#f97316' },
  { id: 'blue', name: 'Ocean Blue', a: '#1d4ed8', b: '#f97316' },
  { id: 'purple', name: 'Royal Purple', a: '#7e22ce', b: '#f59e0b' },
  { id: 'teal', name: 'Teal and Rose', a: '#0f766e', b: '#e11d48' },
  { id: 'gold', name: 'Midnight Gold', a: '#0f172a', b: '#eab308' },
];

export const SINGLE_COLOURS = ['#ea580c', '#0f766e', '#9333ea', '#2563eb', '#db2777', '#ca8a04', '#16a34a', '#0f172a'];

export interface OwnerSettings {
  name: string;
  legalName: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  pan: string;
  address: string;
  city: string;
  /** day of the month rent falls due, 1-28 */
  dueDay: number;
  lateFee: number;
  upiId: string;
  whatsapp: string;
  /** a preset id, or a single hex colour */
  brand: string;
}
