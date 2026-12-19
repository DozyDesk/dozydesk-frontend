import type { Property } from '../../lib/ownerContext';

export const TYPES = ['men', 'women', 'coliving'] as const;

// The same stored values as the mobile app, so both show the same list.
export const AMENITIES = [
  'Fan',
  'Chair',
  'Wardrobe',
  'Wi-Fi',
  'Table',
  'AC',
  'Lunch',
  'Gym',
  'Balcony',
  'Housekeeping',
  'Attached Bathroom',
  'Washing Machine',
  'Power Backup',
  'RO Water',
  'Dinner',
  'Breakfast',
  'Shared Kitchen',
  'TV',
  'Microwave',
  'Refrigerator',
  'CCTV',
  'Induction',
  'Common Sofa',
  'Lift',
  'Terrace Access',
  '2-Wheeler Parking',
  'Car Parking',
  'Security',
  'Geyser',
  'Biometric',
  '24x7 Water',
  'Visitor Lounge',
  'Courier Handling',
];

export interface FormValues {
  name: string;
  property_type: string;
  contact_number: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  floors: string;
  rooms: string;
  beds: string;
  amenities: string[];
  description: string;
}

export const toForm = (p?: Property): FormValues => ({
  name: p?.name ?? '',
  property_type: p?.property_type ?? '',
  contact_number: p?.contact_number ?? '',
  address: p?.address ?? '',
  city: p?.city ?? 'Bengaluru',
  state: p?.state ?? 'Karnataka',
  pincode: p?.pincode ?? '',
  country: p?.country || 'India',
  floors: p ? String(p.floors) : '',
  rooms: p ? String(p.rooms) : '',
  beds: p ? String(p.beds) : '',
  amenities: Array.isArray(p?.amenities) ? (p.amenities as string[]) : [],
  description: p?.description ?? '',
});

const atLeastOne = (value: string) => /^[1-9]\d{0,3}$/.test(value);

/** The translation key of the first problem on a step, or null if the step is complete. */
export function stepProblem(step: number, v: FormValues) {
  if (step === 0) {
    if (v.name.trim().length < 3) return 'badName';
    if (!v.property_type) return 'badType';
    if (!/^[6-9]\d{9}$/.test(v.contact_number)) return 'phoneInvalid';
  }
  if (step === 1) {
    if (v.address.trim().length < 3) return 'badAddress';
    if (!v.city.trim() || !v.state.trim()) return 'badCity';
    if (!/^\d{6}$/.test(v.pincode)) return 'badPincode';
  }
  if (step === 2 && ![v.floors, v.rooms, v.beds].every(atLeastOne)) return 'badCounts';
  return null;
}
