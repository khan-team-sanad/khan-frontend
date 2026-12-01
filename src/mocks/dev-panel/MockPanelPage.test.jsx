import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { renderWithProviders } from '../../../tests/renderWithProviders';
import { useAuthStore } from '@/store/authStore';
import { db } from '../db';
import { devState } from '../devState';
import MockPanelPage from './MockPanelPage';

const rowOf = (name) => screen.getByText(name).closest('tr');

describe('/dev/mock panel (§7.12)', () => {
  it('signs in as a seeded user with one click', async () => {
    const { user } = renderWithProviders(<MockPanelPage />);
    await user.click(within(rowOf('ليلى')).getByRole('button', { name: 'دخول' }));
    expect(useAuthStore.getState().user).toMatchObject({ fullName: 'ليلى', role: 'OWNER' });
    const token = useAuthStore.getState().token;
    expect(db.find('sessions', (s) => s.token === token)).toBeTruthy();
  });

  it('bans and unbans a user, and shows the no-show counter', async () => {
    const { user } = renderWithProviders(<MockPanelPage />);
    expect(within(rowOf('هادي')).getByText('لم يحضر 2')).toBeTruthy();
    await user.click(within(rowOf('سامر')).getByRole('button', { name: 'حظر' }));
    expect(db.find('users', (u) => u.fullName === 'سامر').isBanned).toBe(true);
    expect(within(rowOf('سامر')).getByText('محظور')).toBeTruthy();
    expect(within(rowOf('سامر')).getByRole('button', { name: 'دخول' }).disabled).toBe(true);
    await user.click(within(rowOf('سامر')).getByRole('button', { name: 'فك الحظر' }));
    expect(db.find('users', (u) => u.fullName === 'سامر').isBanned).toBe(false);
  });

  it('advances the mock clock and toggles network failure', async () => {
    const { user } = renderWithProviders(<MockPanelPage />);
    await user.click(screen.getByRole('button', { name: '+ساعة' }));
    expect(devState.get().clockOffsetMs).toBe(3_600_000);
    await user.click(screen.getByRole('switch', { name: 'محاكاة فشل الشبكة' }));
    expect(devState.get().networkFailure).toBe(true);
  });
});
