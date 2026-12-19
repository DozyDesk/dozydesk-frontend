import type { Agreement } from '../../lib/agreement';

export type Status = 'waiting' | 'active' | 'inactive';

export interface AdminProperty {
  id: number;
  name: string;
  city: string;
  state: string;
  address: string;
  pincode: string;
  property_type: 'men' | 'women' | 'coliving' | null;
  contact_number: string | null;
  floors: number;
  rooms: number;
  beds: number;
  created_at: string;
  status: Status;
  owner_name: string;
  owner_phone: string;
  agreement: Agreement | null;
}

export interface PropertyPage {
  results: AdminProperty[];
  total_pages: number;
  default_terms: string;
}

export interface AdminSummary {
  properties: Record<Status, number>;
  owners: number;
  beds: number;
  occupied_beds: number;
  tenants: number;
  monthly_charge: number;
}

export interface Owner {
  id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  joined: string;
  properties: number;
  active: number;
  waiting: number;
}
