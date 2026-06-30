import { atom, selector } from 'recoil';

// Uses the Vite env var when bundled by the frontend, falls back to localhost
export const BACKEND_URL =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_APP_BACKEND_URL) ||
  'http://localhost:3000';

export interface User {
  token: string;
  id: string;
  name: string;
}

export const userAtom = atom<User | null>({
  key: 'user',
  default: selector({
    key: 'user/default',
    get: async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/auth/refresh`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          return data;
        }
      } catch (e) {
        console.error(e);
      }

      return null;
    },
  }),
});
