import { create } from 'zustand';
import { appConfig } from '@/config/appConfig';

let toastSeq = 0;

export const TOAST_TONE = Object.freeze({
  INFO: 'info',
  SUCCESS: 'success',
  ERROR: 'error',
});

/**
 * UI-only state (§5.3): toasts, the mobile menu and the dashboard sidebar. Not persisted.
 */
export const useUiStore = create((set, get) => ({
  /** @type {{ id: number, tone: string, title: string, description?: string, durationMs: number }[]} */
  toasts: [],
  mobileMenuOpen: false,
  sidebarOpen: false,

  pushToast: ({
    tone = TOAST_TONE.INFO,
    title,
    description,
    durationMs = appConfig.toastDurationMs,
  }) => {
    toastSeq += 1;
    const toast = { id: toastSeq, tone, title, description, durationMs };
    set((state) => ({ toasts: [...state.toasts.slice(-3), toast] }));
    return toast.id;
  },
  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),

  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set({ sidebarOpen: !get().sidebarOpen }),
}));

/** Non-hook toast helpers. */
export const toast = {
  info: (title, description) =>
    useUiStore.getState().pushToast({ tone: TOAST_TONE.INFO, title, description }),
  success: (title, description) =>
    useUiStore.getState().pushToast({ tone: TOAST_TONE.SUCCESS, title, description }),
  error: (title, description) =>
    useUiStore.getState().pushToast({ tone: TOAST_TONE.ERROR, title, description }),
};
