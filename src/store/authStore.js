import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '@/utils/storage';

/**
 * Session state (§5.3). Holds the tokens and a minimal user snapshot only;
 * the full profile is server data and lives in the query cache (R5).
 * `refreshToken` renews an expired access token without signing out (OQ-39).
 *
 * @typedef {{ id: string | number, phone: string, fullName: string | null, role: string }} SessionUser
 */
export const useAuthStore = create(
  persist(
    (set) => ({
      /** @type {string | null} */
      token: null,
      /** @type {string | null} */
      refreshToken: null,
      /** @type {SessionUser | null} */
      user: null,

      /** @param {{ token: string, refreshToken?: string | null, user: SessionUser }} session */
      setSession: ({ token, refreshToken = null, user }) => set({ token, refreshToken, user }),

      /** New tokens after a refresh; the user is unchanged. */
      setTokens: ({ token, refreshToken }) =>
        set((state) => ({ token, refreshToken: refreshToken ?? state.refreshToken })),

      /** @param {Partial<SessionUser>} patch */
      updateUser: (patch) =>
        set((state) => (state.user ? { user: { ...state.user, ...patch } } : state)),

      logout: () => set({ token: null, refreshToken: null, user: null }),
    }),
    {
      name: 'khan:auth',
      version: 2,
      // v1 had no refreshToken: keep the session, without one.
      migrate: (persisted) => ({ refreshToken: null, ...persisted }),
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({
        token: state.token,
        refreshToken: state.refreshToken,
        user: state.user,
      }),
    },
  ),
);

/** Non-hook accessors for the API client. */
export const authSession = {
  token: () => useAuthStore.getState().token,
  refreshToken: () => useAuthStore.getState().refreshToken,
  user: () => useAuthStore.getState().user,
  setTokens: (tokens) => useAuthStore.getState().setTokens(tokens),
  logout: () => useAuthStore.getState().logout(),
};
