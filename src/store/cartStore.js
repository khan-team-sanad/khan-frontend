import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '@/utils/storage';

/**
 * The cart and the booking draft (§5.3). Local only: the backend keeps no cart (no
 * CartItem in the ERD), so a visitor can add items and signs in at checkout (P3.8).
 * Holds references and choices only, NEVER an amount: every figure comes from the
 * server quote (R3). Both survive closing the browser (P4 acceptance 1).
 *
 * @typedef {{ kind: 'TOOL' | 'PACKAGE', id: string | number }} CartItem
 * @typedef {{ lat: number, lng: number, addressText: string }} DraftLocation
 * @typedef {{
 *   rentalType: 'HOUR' | 'DAY',
 *   startTime: string | null,
 *   duration: number,
 *   deliveryMethod: 'PICKUP' | 'DELIVERY',
 *   returnMethod: 'SELF' | 'COLLECTION',
 *   location: DraftLocation | null,
 *   protectionSelected: boolean,
 *   technicianRequested: boolean,
 *   currentStep: number,
 * }} BookingDraft
 */

/** @type {BookingDraft} */
export const EMPTY_DRAFT = Object.freeze({
  rentalType: 'DAY',
  startTime: null,
  duration: 1,
  deliveryMethod: 'PICKUP',
  returnMethod: 'SELF',
  location: null,
  protectionSelected: false,
  technicianRequested: false,
  currentStep: 0,
});

const sameItem = (a, b) => a.kind === b.kind && String(a.id) === String(b.id);

export const useCartStore = create(
  persist(
    (set, get) => ({
      /** @type {CartItem[]} */
      items: [],
      /** @type {BookingDraft} */
      draft: { ...EMPTY_DRAFT },

      /** Adds an item once; adding it again is a no-op. @param {CartItem} item */
      add: (item) =>
        set((state) =>
          state.items.some((i) => sameItem(i, item))
            ? state
            : { items: [...state.items, { kind: item.kind, id: item.id }] },
        ),

      /** @param {CartItem} item */
      remove: (item) => set((state) => ({ items: state.items.filter((i) => !sameItem(i, item)) })),

      /** @param {CartItem} item */
      has: (item) => get().items.some((i) => sameItem(i, item)),

      clear: () => set({ items: [] }),

      /** @param {Partial<BookingDraft>} patch */
      setDraft: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),

      /** @param {number} step */
      setStep: (step) => set((state) => ({ draft: { ...state.draft, currentStep: step } })),

      /** After a booking is created: empty cart, fresh draft (P4.8). */
      completeBooking: () => set({ items: [], draft: { ...EMPTY_DRAFT } }),
    }),
    {
      name: 'khan:cart',
      version: 2,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({ items: state.items, draft: state.draft }),
      // v1 stored items only.
      migrate: (persisted) => ({
        items: persisted?.items ?? [],
        draft: { ...EMPTY_DRAFT, ...(persisted?.draft ?? {}) },
      }),
    },
  ),
);

/** Hook: is this item in the cart? Re-renders only when that answer changes. */
export function useInCart(kind, id) {
  return useCartStore((s) => s.items.some((i) => sameItem(i, { kind, id })));
}

/** Hook: number of cart lines (CartIndicator). */
export function useCartCount() {
  return useCartStore((s) => s.items.length);
}
