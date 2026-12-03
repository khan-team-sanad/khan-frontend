import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authSession, useAuthStore } from './authStore';
import { TOAST_TONE, toast, useUiStore } from './uiStore';
import { EMPTY_DRAFT, useCartStore } from './cartStore';

const user = { id: 2, phone: '0911111111', fullName: 'سامر', role: 'CUSTOMER' };

describe('authStore (§5.3)', () => {
  it('sets, patches and clears the session', () => {
    useAuthStore.getState().setSession({ token: 't1', user });
    expect(authSession.token()).toBe('t1');
    expect(authSession.user()).toEqual(user);

    useAuthStore.getState().updateUser({ fullName: 'سامر الأحمد' });
    expect(authSession.user().fullName).toBe('سامر الأحمد');

    authSession.logout();
    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null });
  });

  it('ignores profile patches when signed out', () => {
    useAuthStore.getState().updateUser({ fullName: 'x' });
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('persists only the token and user to localStorage', () => {
    useAuthStore.getState().setSession({ token: 't2', user });
    const saved = JSON.parse(localStorage.getItem('khan:auth'));
    expect(saved.state).toEqual({ token: 't2', refreshToken: null, user });
  });
});

describe('uiStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('pushes typed toasts and keeps at most four', () => {
    toast.info('1');
    toast.success('2', 'تفاصيل');
    toast.error('3');
    toast.info('4');
    toast.info('5');
    const toasts = useUiStore.getState().toasts;
    expect(toasts).toHaveLength(4);
    expect(toasts.map((t) => t.title)).toEqual(['2', '3', '4', '5']);
    expect(toasts[1].tone).toBe(TOAST_TONE.ERROR);
    expect(toasts[0].description).toBe('تفاصيل');
  });

  it('dismisses and clears toasts', () => {
    const id = toast.info('x');
    toast.info('y');
    useUiStore.getState().dismissToast(id);
    expect(useUiStore.getState().toasts.map((t) => t.title)).toEqual(['y']);
    useUiStore.getState().clearToasts();
    expect(useUiStore.getState().toasts).toEqual([]);
  });

  it('toggles the menus', () => {
    const s = useUiStore.getState();
    s.setMobileMenuOpen(true);
    expect(useUiStore.getState().mobileMenuOpen).toBe(true);
    s.setSidebarOpen(true);
    s.toggleSidebar();
    expect(useUiStore.getState().sidebarOpen).toBe(false);
  });
});

describe('cartStore: checkout draft only (§5.3, khan-api Full)', () => {
  it('patches the draft and moves between steps', () => {
    useCartStore.getState().setDraft({ rentalType: 'HOUR', duration: 3 });
    useCartStore.getState().setStep(2);
    expect(useCartStore.getState().draft).toMatchObject({
      rentalType: 'HOUR',
      duration: 3,
      currentStep: 2,
    });
    useCartStore.getState().completeBooking();
    expect(useCartStore.getState().draft).toEqual({ ...EMPTY_DRAFT });
  });

  it('persists only the draft, never cart lines, a start time or an amount (R3)', () => {
    useCartStore.getState().setDraft({ duration: 2 });
    const saved = JSON.parse(localStorage.getItem('khan:cart'));
    expect(Object.keys(saved.state)).toEqual(['draft']);
    expect(saved.state.draft).toMatchObject({ rentalType: 'DAY', duration: 2 });
    expect(saved.state.draft).not.toHaveProperty('startTime');
  });
});
