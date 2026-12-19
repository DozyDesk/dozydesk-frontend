export interface Bed {
  id: number;
  bed_number: string;
  is_occupied: boolean;
  tenant_name?: string | null;
}

export interface Room {
  id: number;
  name: string;
  capacity: number;
  floor: number;
  room_type: 'ac' | 'nonac';
  beds: Bed[];
}
