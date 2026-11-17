import { create } from "zustand";
import type { User } from "@/lib/api/auth";
import { meApi, refreshApi, loginApi, logoutApi } from "@/lib/api/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}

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

  initialize: async () => {
    try {
      await refreshApi();
      const user = await meApi();
      set({ user, initialized: true });
    } catch {
      set({ user: null, initialized: true });
    }
  },
}));
