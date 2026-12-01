import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/mocks/db';
import { devState, mockClock } from '@/mocks/devState';
import { MOCK_ENV, MOCK_PASSWORD } from '@/mocks/mockEnv';
import { useAuthStore } from '@/store/authStore';
import { currentPath, renderApp, signInAs } from './renderApp';

/**
 * P2 acceptance criteria (CLAUDE.md §7, P2) run against the real screens and the mock server.
 * Seeded users (§7.12): سامر 0911111111, وسيم 0966666666 (banned), password Khan1234.
 */
const CODE = MOCK_ENV.otp.fixedCode;
const SAMER = '0911111111';
const WASIM = '0966666666';

const phoneInput = () => screen.getByLabelText(/رقم الموبايل/);
const passwordInput = () => screen.getByLabelText(/^كلمة السر/);
const confirmInput = () => screen.getByLabelText(/^تأكيد كلمة السر/);
const button = (name) => screen.getByRole('button', { name });

async function enterPhoneAndSend(user, phone) {
  await screen.findByRole('heading', { level: 1 });
  await user.type(phoneInput(), phone);
  await user.click(button('إرسال الكود'));
}

async function enterCode(user, code) {
  const input = await screen.findByLabelText(/كود التحقق/);
  await user.clear(input);
  await user.type(input, code);
  await user.click(button('تأكيد'));
}

async function login(user, phone, password) {
  await screen.findByRole('heading', { name: 'تسجيل الدخول' });
  await user.type(phoneInput(), phone);
  await user.type(passwordInput(), password);
  await user.click(button('تسجيل الدخول'));
}

describe('P2-1: registration with OTP signs in as CUSTOMER', () => {
  it('phone → code → password → signed in', async () => {
    const { user, router } = renderApp('/register');
    await enterPhoneAndSend(user, '0912345678');

    await screen.findByRole('heading', { name: 'أدخل كود التحقق' });
    // The resend link waits first (G11).
    expect(screen.getByText(/يمكنك طلب كود جديد بعد/)).toBeTruthy();
    await enterCode(user, CODE);

    await screen.findByRole('heading', { name: 'اختر كلمة السر' });
    await user.type(screen.getByLabelText(/الاسم/), 'رنا');
    await user.type(passwordInput(), 'Rana2026');
    await user.type(confirmInput(), 'Rana2026');
    await user.click(button('إنشاء الحساب'));

    await waitFor(() => expect(currentPath(router)).toBe('/'));
    expect(useAuthStore.getState().user).toMatchObject({
      phone: '0912345678',
      role: 'CUSTOMER',
      fullName: 'رنا',
    });
    expect(db.find('users', (u) => u.phone === '0912345678')).toMatchObject({ role: 'CUSTOMER' });
    expect(await screen.findByText('أهلاً بك في خان')).toBeTruthy();
  });

  it('accepts Arabic-Indic digits and validates the password locally', async () => {
    const { user } = renderApp('/register');
    await enterPhoneAndSend(user, '٠٩١٢٣٤٥٦٧٨');
    await enterCode(user, CODE);
    await screen.findByRole('heading', { name: 'اختر كلمة السر' });
    await user.type(passwordInput(), 'short');
    await user.type(confirmInput(), 'other');
    await user.click(button('إنشاء الحساب'));
    expect(await screen.findByText('كلمة السر 8 أحرف على الأقل.')).toBeTruthy();
    expect(screen.getByText('كلمتا السر غير متطابقتين.')).toBeTruthy();
  });

  it('restarts the flow when the verify step is opened directly', async () => {
    const { router } = renderApp('/register/verify');
    await waitFor(() => expect(currentPath(router)).toBe('/register'));
  });
});

describe('P2-2: a registered phone is refused with a login link', () => {
  it('shows PHONE_ALREADY_REGISTERED and links to login', async () => {
    const { user, router } = renderApp('/register');
    await enterPhoneAndSend(user, SAMER);
    const message = await screen.findByText('هذا الرقم مسجّل مسبقاً.');
    const alert = message.closest('[role="alert"]');
    await user.click(within(alert).getByRole('link', { name: 'تسجيل الدخول' }));
    await waitFor(() => expect(currentPath(router)).toBe('/login'));
    expect(phoneInput().value).toBe(SAMER);
  });
});

describe('P2-3: each OTP failure has its own message', () => {
  it('wrong code', async () => {
    const { user } = renderApp('/register');
    await enterPhoneAndSend(user, '0912345678');
    await enterCode(user, '000000');
    expect(await screen.findByText('كود التحقق غير صحيح.')).toBeTruthy();
  });

  it('expired code', async () => {
    const { user } = renderApp('/register');
    await enterPhoneAndSend(user, '0912345678');
    await screen.findByLabelText(/كود التحقق/);
    mockClock.advance((MOCK_ENV.otp.ttlMinutes + 1) * 60_000);
    await enterCode(user, CODE);
    expect(await screen.findByText(/انتهت صلاحية كود التحقق/)).toBeTruthy();
    expect(screen.getByText('اطلب كوداً جديداً')).toBeTruthy();
  });

  it('too many attempts', async () => {
    const { user } = renderApp('/register');
    await enterPhoneAndSend(user, '0912345678');
    for (let i = 0; i < MOCK_ENV.otp.maxAttempts - 1; i += 1) {
      await enterCode(user, '000000');
      await screen.findByText('كود التحقق غير صحيح.');
    }
    await enterCode(user, '000000');
    expect(await screen.findByText(/تجاوزت عدد المحاولات المسموح/)).toBeTruthy();
    // The code field is locked until a new code is requested.
    expect(screen.getByLabelText(/كود التحقق/).disabled).toBe(true);
  });

  it('too many SMS for the number', async () => {
    const phone = '0912345678';
    const now = mockClock.nowMs();
    for (let i = 0; i < MOCK_ENV.otp.maxPerHour; i += 1) {
      db.insert('otpRequests', {
        phone,
        purpose: 'REGISTER',
        code: CODE,
        attempts: 0,
        createdAt: new Date(now - (i + 2) * 60_000).toISOString(),
        expiresAt: new Date(now + 60_000).toISOString(),
        verifiedAt: null,
      });
    }
    const { user } = renderApp('/register');
    await enterPhoneAndSend(user, phone);
    expect(await screen.findByText(/طلبت رسائل كثيرة/)).toBeTruthy();
    expect(screen.getByText(/حاول بعد/)).toBeTruthy();
  });
});

describe('P2-4: login with phone and password, no code', () => {
  it('signs in and honours ?next=', async () => {
    const { user, router } = renderApp(`/login?next=${encodeURIComponent('/account/profile')}`);
    await login(user, SAMER, MOCK_PASSWORD);
    await waitFor(() => expect(currentPath(router)).toBe('/account/profile'));
    expect(useAuthStore.getState().user.role).toBe('CUSTOMER');
  });

  it('shows INVALID_CREDENTIALS in place', async () => {
    const { user } = renderApp('/login');
    await login(user, SAMER, 'Wrong1234');
    expect(await screen.findByText('رقم الموبايل أو كلمة السر غير صحيحة.')).toBeTruthy();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('ignores an external ?next=', async () => {
    const { user, router } = renderApp(`/login?next=${encodeURIComponent('//evil.example')}`);
    await login(user, SAMER, MOCK_PASSWORD);
    await waitFor(() => expect(currentPath(router)).toBe('/'));
  });

  it('sends visitors of a protected page to login and back', async () => {
    const { user, router } = renderApp('/account/profile');
    await waitFor(() =>
      expect(currentPath(router)).toBe(`/login?next=${encodeURIComponent('/account/profile')}`),
    );
    await login(user, SAMER, MOCK_PASSWORD);
    await waitFor(() => expect(currentPath(router)).toBe('/account/profile'));
  });
});

describe('P2-5: password recovery changes the password', () => {
  it('new password works, old one does not', async () => {
    const { user, router } = renderApp('/forgot-password');
    await enterPhoneAndSend(user, SAMER);
    await enterCode(user, CODE);
    await screen.findByRole('heading', { name: 'كلمة سر جديدة' });
    expect(screen.queryByLabelText(/الاسم/)).toBeNull();
    await user.type(passwordInput(), 'NewPass99');
    await user.type(confirmInput(), 'NewPass99');
    await user.click(button('حفظ كلمة السر'));

    await waitFor(() => expect(currentPath(router)).toBe('/login'));
    expect(screen.getByText('تم تغيير كلمة السر')).toBeTruthy();
    expect(phoneInput().value).toBe(SAMER);

    await user.type(passwordInput(), MOCK_PASSWORD);
    await user.click(button('تسجيل الدخول'));
    expect(await screen.findByText('رقم الموبايل أو كلمة السر غير صحيحة.')).toBeTruthy();

    await user.clear(passwordInput());
    await user.type(passwordInput(), 'NewPass99');
    await user.click(button('تسجيل الدخول'));
    await waitFor(() => expect(useAuthStore.getState().user?.phone).toBe(SAMER));
  });
});

describe('P2-6: banned users (C43)', () => {
  it('cannot sign in', async () => {
    const { user } = renderApp('/login');
    await login(user, WASIM, MOCK_PASSWORD);
    expect(await screen.findByText('تم إيقاف هذا الحساب.')).toBeTruthy();
    expect(screen.getByText('الحساب موقوف')).toBeTruthy();
    expect(useAuthStore.getState().token).toBeNull();
  });

  it('are signed out on the first request after being banned mid-session', async () => {
    const samer = signInAs(SAMER);
    db.update('users', samer.id, { isBanned: true });
    const { router } = renderApp('/account/profile');
    await waitFor(() => expect(currentPath(router)).toBe('/login'));
    expect(useAuthStore.getState().token).toBeNull();
    expect(await screen.findByText('تم إيقاف هذا الحساب.')).toBeTruthy();
  });
});

describe('P2-7 and G2: profile and roles', () => {
  it.each([
    ['0933333333', 'OWNER'],
    ['0944444444', 'TECHNICIAN'],
    ['0900000000', 'ADMIN'],
  ])('%s (%s) reaches the profile', async (phone) => {
    signInAs(phone);
    renderApp('/account/profile');
    expect(await screen.findByDisplayValue(phone)).toBeTruthy();
  });

  it('name is optional and the phone is read-only (G2, م-19)', async () => {
    signInAs(SAMER);
    const { user } = renderApp('/account/profile');
    const phone = await screen.findByDisplayValue(SAMER);
    expect(phone.readOnly).toBe(true);

    const name = screen.getByLabelText(/الاسم/);
    expect(name.value).toBe('سامر');
    await user.clear(name);
    await user.type(name, 'سامر الأحمد');
    await user.click(button('حفظ'));
    expect(await screen.findByText('حُفظ الاسم.')).toBeTruthy();
    expect(db.find('users', (u) => u.phone === SAMER).fullName).toBe('سامر الأحمد');
    expect(useAuthStore.getState().user.fullName).toBe('سامر الأحمد');

    await user.clear(screen.getByLabelText(/الاسم/));
    await user.click(button('حفظ'));
    await waitFor(() => expect(db.find('users', (u) => u.phone === SAMER).fullName).toBeNull());
  });

  it('a signed-in user opening /login goes on to the landing page', async () => {
    signInAs(SAMER);
    const { router } = renderApp('/login');
    await waitFor(() => expect(currentPath(router)).toBe('/'));
  });

  it('logout clears the session and revokes the token on the server (OQ-33)', async () => {
    signInAs(SAMER);
    const token = useAuthStore.getState().token;
    const { user, router } = renderApp('/account/profile');
    await screen.findByDisplayValue(SAMER);
    await user.click(button('تسجيل الخروج'));
    await waitFor(() => expect(currentPath(router)).toBe('/'));
    expect(useAuthStore.getState().token).toBeNull();
    await waitFor(() => expect(db.find('sessions', (s) => s.token === token)).toBeNull());
  });

  it('logout still signs out locally when the network fails', async () => {
    signInAs(SAMER);
    const { user, router } = renderApp('/account/profile');
    await screen.findByDisplayValue(SAMER);
    devState.set({ networkFailure: true });
    await user.click(button('تسجيل الخروج'));
    await waitFor(() => expect(currentPath(router)).toBe('/'));
    expect(useAuthStore.getState().token).toBeNull();
  });
});
