import { useOutletContext } from 'react-router';

export type PropertyRole = 'owner' | 'manager' | 'tenant';

export interface Property {
  id: number;
  name: string;
  is_active: boolean;
  my_role: PropertyRole;
  property_type: 'men' | 'women' | 'coliving' | null;
  contact_number: string | null;
  address: string;
  city: string;
  state: string;
  pincode: string;
  country: string | null;
  floors: number;
  rooms: number;
  beds: number;
  amenities: unknown;
  description: string;
}

/**
 * What the person may do in the chosen property, from their role in it.
 * Only hides screens; the backend is what refuses.
 */
export function permissions(role: PropertyRole | undefined) {
  const owner = role === 'owner';
  const staff = owner || role === 'manager';
  return {
    owner,
    staff,
    tenant: role === 'tenant',
    manageRooms: owner,
    manageTenants: staff,
    approvePayments: owner,
    seeMoney: owner,
    manageManagers: owner,
    manageProperties: owner,
    manageBank: owner,
    editFood: staff,
    postAnnouncements: staff,
  };
}

export type Permissions = ReturnType<typeof permissions>;

export interface OwnerContext {
  properties: Property[];
  /** The property chosen in the top bar; undefined only when the person has none. */
  property: Property | undefined;
  /** Reloads the list and selects the saved property. */
  onSaved: (id: number) => void;
  can: Permissions;
}

export const useOwnerContext = () => useOutletContext<OwnerContext>();
