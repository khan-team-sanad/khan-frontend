import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { authSession, useAuthStore } from './authStore';
import { TOAST_TONE, toast, useUiStore } from './uiStore';
import { useCartStore } from './cartStore';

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

describe('cartStore (§5.3, P3.8)', () => {
  it('adds once, removes, and answers "has"', () => {
    const cart = useCartStore.getState();
    cart.add({ kind: 'TOOL', id: 1 });
    cart.add({ kind: 'TOOL', id: 1 });
    cart.add({ kind: 'PACKAGE', id: 1 });
    expect(useCartStore.getState().items).toEqual([
      { kind: 'TOOL', id: 1 },
      { kind: 'PACKAGE', id: 1 },
    ]);
    expect(useCartStore.getState().has({ kind: 'TOOL', id: '1' })).toBe(true);
    useCartStore.getState().remove({ kind: 'TOOL', id: 1 });
    expect(useCartStore.getState().has({ kind: 'TOOL', id: 1 })).toBe(false);
    useCartStore.getState().clear();
    expect(useCartStore.getState().items).toEqual([]);
  });

  it('never stores a price: extra fields are dropped, and it survives reloads', () => {
    useCartStore.getState().add({ kind: 'TOOL', id: 3, dailyPrice: 150 });
    expect(useCartStore.getState().items).toEqual([{ kind: 'TOOL', id: 3 }]);
    const saved = JSON.parse(localStorage.getItem('khan:cart'));
    expect(saved.state.items).toEqual([{ kind: 'TOOL', id: 3 }]);
    expect(saved.state.draft).toMatchObject({ rentalType: 'DAY', duration: 1 });
  });
});
