import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { zustandStorage } from '@/utils/storage';

/**
 * The checkout draft (§5.3): the customer's choices while confirming the cart. The cart
 * itself lives on the server since the «Khan API — Full» release (2026-12-03), so its
 * lines are server data in the query cache (R5), not here. Holds choices only, NEVER an
 * amount (R3). There is no start time: the rental clock starts at handover.
 *
 * @typedef {{ lat: number, lng: number, addressText: string }} DraftLocation
 * @typedef {{
 *   rentalType: 'HOUR' | 'DAY',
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
  duration: 1,
  deliveryMethod: 'PICKUP',
  returnMethod: 'SELF',
  location: null,
  protectionSelected: false,
  technicianRequested: false,
  currentStep: 0,
});

export const useCartStore = create(
  persist(
    (set) => ({
      /** @type {BookingDraft} */
      draft: { ...EMPTY_DRAFT },

      /** @param {Partial<BookingDraft>} patch */
      setDraft: (patch) => set((state) => ({ draft: { ...state.draft, ...patch } })),

      /** @param {number} step */
      setStep: (step) => set((state) => ({ draft: { ...state.draft, currentStep: step } })),

      /** After a booking is confirmed: a fresh draft (P4.8). */
      completeBooking: () => set({ draft: { ...EMPTY_DRAFT } }),
    }),
    {
      name: 'khan:cart',
      version: 3,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (state) => ({ draft: state.draft }),
      // v1/v2 kept the cart lines locally and a start time: both are dropped.
      migrate: (persisted) => {
        const { startTime: _startTime, ...draft } = persisted?.draft ?? {};
        return { draft: { ...EMPTY_DRAFT, ...draft } };
      },
    },
  ),
);
