/** Payment status in the backend: waiting for approval, not paid, paid. */
export type Tab = 'pending' | 'todo' | 'completed';

export interface Payment {
  id: number;
  tenant_name: string;
  tenant_phone: string;
  room_name: string | null;
  month: string;
  payment_amount: string;
  payment_mode: 'upi' | 'cash' | '' | null;
  payment_screenshot: string | null;
  decline_reason?: string | null;
  created_at?: string;
  approved_at: string | null;
  approved_by_name?: string | null;
}
