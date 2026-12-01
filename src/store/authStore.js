import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '@/utils/storage';

/**
 * Session state (§5.3). Holds the token and a minimal user snapshot only;
 * the full profile is server data and lives in the query cache (R5).
 *
 * @typedef {{ id: string | number, phone: string, fullName: string | null, role: string }} SessionUser
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      /** @type {string | null} */
      token: null,
      /** @type {SessionUser | null} */
      user: null,

      /** @param {{ token: string, user: SessionUser }} session */
      setSession: ({ token, user }) => set({ token, user }),

      /** @param {Partial<SessionUser>} patch */
      updateUser: (patch) =>
        set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),

      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'khan:auth',
      version: 1,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
);

/** Non-hook accessors for the API client. */
export const authSession = {
  token: () => useAuthStore.getState().token,
  user: () => useAuthStore.getState().user,
  logout: () => useAuthStore.getState().logout(),
};
