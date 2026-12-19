import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface User {
  id: number;
  full_name: string;
  phone_number: string;
  role: 'admin' | 'owner' | 'manager' | 'tenant';
  /** Managers and tenants: the property they belong to. */
  property_id?: number;
  property_name?: string;
}

export interface Tokens {
  access: string;
  refresh: string;
}

interface Session {
  access: string | null;
  refresh: string | null;
  user: User | null;
  signIn: (tokens: Tokens, user: User) => void;
  setTokens: (tokens: Tokens) => void;
  clear: () => void;
}

// The access token stays in memory. The refresh token lasts only as long as the browser tab,
// until the backend can set HttpOnly cookies.
export const useSession = create<Session>()(
  persist(
    (set) => ({
      access: null,
      refresh: null,
      user: null,
      signIn: ({ access, refresh }, user) => set({ access, refresh, user }),
      setTokens: ({ access, refresh }) => set({ access, refresh }),
      clear: () => set({ access: null, refresh: null, user: null }),
    }),
    {
      name: 'dozydesk-session',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ refresh, user }) => ({ refresh, user }),
    },
  ),
);
