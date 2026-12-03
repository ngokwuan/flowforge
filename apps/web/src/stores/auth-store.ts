import { create } from 'zustand';
import type { User } from '@/lib/api/auth';
import { meApi, refreshApi, loginApi, logoutApi } from '@/lib/api/auth';

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}
let initializing: Promise<void> | null = null;
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  login: async (email, password) => {
    set({ loading: true });
    try {
      const data = await loginApi(email, password);
      set({ user: data.user, loading: false });
    } catch (error) {
      set({ loading: false });
      throw error;
    }
  },

  logout: async () => {
    await logoutApi();
    set({ user: null });
  },

  initialize: () =>
    (initializing ??= (async () => {
      try {
        await refreshApi();
        set({ user: await meApi(), initialized: true });
      } catch {
        set({ user: null, initialized: true });
      }
    })()),
}));
