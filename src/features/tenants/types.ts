export interface Tenant {
  id: number;
  name: string;
  phone_number: string;
  email: string | null;
  room_name: string;
  bed_name: string;
  rent_amount: number;
  deposite_amount: number;
  isDocVerified?: boolean;
  is_on_notice: boolean;
  move_out_date: string | null;
}

export type NoticeAction = 'start' | 'cancel' | 'complete';
