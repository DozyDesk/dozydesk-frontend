/** A rent row as the backend sends it to the tenant. */
export interface Rent {
  id: number;
  month: string;
  payment_amount: string;
  payment_mode: 'upi' | 'cash' | '' | null;
  status: 'todo' | 'pending' | 'completed' | 'declined';
  approved_at: string | null;
  approved_by_name: string | null;
  property_name: string;
  room: string | null;
  floor: number | null;
  bed_number: string | null;
  decline_reason: string | null;
}

export const STATUS_TONE = {
  todo: 'red',
  declined: 'red',
  pending: 'amber',
  completed: 'green',
} as const;
