export interface Owner {
  id: number;
  name: string;
  legal_name: string | null;
  contact_person: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  pan: string | null;
  address: string | null;
  city: string | null;
  rent_due_day: number;
  late_fee: number;
  upi_id: string | null;
  whatsapp_number: string | null;
  theme: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  total_buildings?: number;
  total_units?: number;
  total_users?: number;
}
