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

/**
 * Registration in the backend's order (OQ-38): details first, then the texted code.
 * @param {{ phone?: string, first?: string, last?: string, password?: string, confirm?: string }} [v]
 */
async function fillRegister(user, v = {}) {
  const {
    phone = '0912345678',
    first = 'رنا',
    last = 'الخطيب',
    password = 'Rana2026',
    confirm = password,
  } = v;
  await screen.findByRole('heading', { name: 'إنشاء حساب' });
  if (first) await user.type(screen.getByLabelText(/الاسم الأول/), first);
  if (last) await user.type(screen.getByLabelText(/اسم العائلة/), last);
  if (phone) await user.type(phoneInput(), phone);
  if (password) await user.type(passwordInput(), password);
  if (confirm) await user.type(confirmInput(), confirm);
  await user.click(button('إنشاء الحساب'));
}

describe('P2-1: registration with OTP signs in as CUSTOMER', () => {
  it('details → code → signed in (OQ-38)', async () => {
    const { user, router } = renderApp('/register');
    await fillRegister(user);

    await screen.findByRole('heading', { name: 'أدخل كود التحقق' });
    // A registration code is sent by the register call only: no resend button (OQ-38).
    expect(screen.queryByText(/يمكنك طلب كود جديد بعد/)).toBeNull();
    expect(screen.getByRole('link', { name: 'عُد وأعد إرسال بياناتك' })).toBeTruthy();
    await enterCode(user, CODE);

    await waitFor(() => expect(currentPath(router)).toBe('/'));
    expect(useAuthStore.getState()).toMatchObject({
      user: { phone: '0912345678', role: 'CUSTOMER', fullName: 'رنا الخطيب' },
    });
    expect(useAuthStore.getState().refreshToken).toBeTruthy();
    expect(db.find('users', (u) => u.phone === '0912345678')).toMatchObject({ role: 'CUSTOMER' });
    expect(await screen.findByText('أهلاً بك في خان')).toBeTruthy();
  });

  it('accepts Arabic-Indic digits and validates names and password locally', async () => {
    const { user } = renderApp('/register');
    await fillRegister(user, { first: '', last: '', password: 'short', confirm: 'other' });
    expect(await screen.findByText('أدخل اسمك الأول.')).toBeTruthy();
    expect(screen.getByText('أدخل اسم العائلة.')).toBeTruthy();
    expect(screen.getByText('كلمة السر 8 أحرف على الأقل.')).toBeTruthy();
    expect(screen.getByText('كلمتا السر غير متطابقتين.')).toBeTruthy();
    expect(db.filter('otpRequests', () => true)).toHaveLength(0);
  });

  it('normalises Arabic-Indic digits in the phone', async () => {
    const { user } = renderApp('/register');
    await fillRegister(user, { phone: '٠٩١٢٣٤٥٦٧٨' });
    await screen.findByRole('heading', { name: 'أدخل كود التحقق' });
    expect(screen.getByText('0912345678')).toBeTruthy();
  });

  it('restarts the flow when the verify step is opened directly', async () => {
    const { router } = renderApp('/register/verify');
    await waitFor(() => expect(currentPath(router)).toBe('/register'));
  });
});

describe('P2-2: a registered phone is refused with a login link', () => {
  it('shows PHONE_ALREADY_REGISTERED and links to login', async () => {
    const { user, router } = renderApp('/register');
    await fillRegister(user, { phone: SAMER });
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
    await fillRegister(user);
    await enterCode(user, '000000');
    expect(await screen.findByText('كود التحقق غير صحيح.')).toBeTruthy();
  });

  it('expired code', async () => {
    const { user } = renderApp('/register');
    await fillRegister(user);
    await screen.findByLabelText(/كود التحقق/);
    mockClock.advance((MOCK_ENV.otp.ttlMinutes + 1) * 60_000);
    await enterCode(user, CODE);
    expect(await screen.findByText(/انتهت صلاحية كود التحقق/)).toBeTruthy();
    expect(screen.getByText('اطلب كوداً جديداً')).toBeTruthy();
  });

  it('too many attempts', async () => {
    const { user } = renderApp('/register');
    await fillRegister(user);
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
    await fillRegister(user, { phone });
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

  it.each(['+963911111111', '00963911111111'])(
    'accepts the international form %s (the backend accepts all three)',
    async (phone) => {
      const { user, router } = renderApp('/login');
      await login(user, phone, MOCK_PASSWORD);
      await waitFor(() => expect(currentPath(router)).toBe('/'));
      expect(useAuthStore.getState().user).toMatchObject({ phone: SAMER, role: 'CUSTOMER' });
    },
  );

  it('shows INVALID_CREDENTIALS in place', async () => {
    const { user } = renderApp('/login');
    await login(user, SAMER, 'Wrong1234');
    expect(await screen.findByText('رقم الهاتف أو كلمة المرور غير صحيحة')).toBeTruthy();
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
    expect(await screen.findByText('رقم الهاتف أو كلمة المرور غير صحيحة')).toBeTruthy();

    await user.clear(passwordInput());
    await user.type(passwordInput(), 'NewPass99');
    await user.click(button('تسجيل الدخول'));
    await waitFor(() => expect(useAuthStore.getState().user?.phone).toBe(SAMER));
  });
});

describe('P2-5b: recovery checks the code with the new password (OQ-38)', () => {
  it('a wrong code shows on the last step, with a way back to retype it', async () => {
    const { user, router } = renderApp('/forgot-password');
    await enterPhoneAndSend(user, SAMER);
    await enterCode(user, '000000');
    await screen.findByRole('heading', { name: 'كلمة سر جديدة' });
    await user.type(passwordInput(), 'NewPass99');
    await user.type(confirmInput(), 'NewPass99');
    await user.click(button('حفظ كلمة السر'));
    expect(await screen.findByText('كود التحقق غير صحيح.')).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'أعد إدخال الكود' }));
    await waitFor(() => expect(currentPath(router)).toBe('/forgot-password/verify'));
    await enterCode(user, CODE);
    await screen.findByRole('heading', { name: 'كلمة سر جديدة' });
  });
});

describe('OQ-39: an expired access token is renewed silently', () => {
  it('refreshes once, retries the request and keeps the session', async () => {
    const samer = db.find('users', (u) => u.phone === SAMER);
    db.insert('sessions', {
      token: 'tok_expired',
      refreshToken: 'ref_valid',
      userId: samer.id,
      createdAt: mockClock.iso(),
    });
    // The access token is no longer known to the server; the refresh token still is.
    db.update('sessions', db.find('sessions', (s) => s.token === 'tok_expired').id, {
      token: 'tok_rotated_away',
    });
    useAuthStore.getState().setSession({
      token: 'tok_expired',
      refreshToken: 'ref_valid',
      user: { id: samer.id, phone: SAMER, fullName: 'سامر', role: 'CUSTOMER' },
    });
    renderApp('/account/profile');
    expect(await screen.findByDisplayValue(SAMER)).toBeTruthy();
    expect(useAuthStore.getState().token).not.toBe('tok_expired');
    expect(useAuthStore.getState().refreshToken).toBe('ref_valid');
  });

  it('signs out when the refresh token is refused too', async () => {
    const samer = db.find('users', (u) => u.phone === SAMER);
    useAuthStore.getState().setSession({
      token: 'tok_dead',
      refreshToken: 'ref_dead',
      user: { id: samer.id, phone: SAMER, fullName: 'سامر', role: 'CUSTOMER' },
    });
    const { router } = renderApp('/account/profile');
    await waitFor(() => expect(currentPath(router)).toMatch(/^\/login/));
    expect(useAuthStore.getState().token).toBeNull();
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

  it('the names are edited after «تعديل»; the phone stays read-only (G2, OQ-38)', async () => {
    signInAs(SAMER);
    const { user } = renderApp('/account/profile');
    const phone = await screen.findByDisplayValue(SAMER);
    expect(phone.readOnly).toBe(true);

    const first = screen.getByLabelText(/الاسم الأول/);
    expect(first.readOnly).toBe(true);
    await user.click(button('تعديل'));
    expect(first.readOnly).toBe(false);
    await user.clear(first);
    await user.type(first, 'سامر');
    const last = screen.getByLabelText(/الاسم الأخير/);
    await user.clear(last);
    await user.type(last, 'الأحمد');
    await user.click(button('حفظ'));
    expect(await screen.findByText('حُفظ الاسم.')).toBeTruthy();
    const saved = db.find('users', (u) => u.phone === SAMER);
    expect([saved.firstName, saved.lastName]).toEqual(['سامر', 'الأحمد']);
    expect(useAuthStore.getState().user.fullName).toBe('سامر الأحمد');
    expect(screen.getByRole('heading', { level: 1, name: 'سامر الأحمد' })).toBeTruthy();
  });

  it('an empty first name is refused before sending', async () => {
    signInAs(SAMER);
    const { user } = renderApp('/account/profile');
    await user.click(await screen.findByRole('button', { name: 'تعديل' }));
    await user.clear(screen.getByLabelText(/الاسم الأول/));
    await user.type(screen.getByLabelText(/الاسم الأخير/), 'x');
    await user.click(button('حفظ'));
    expect(await screen.findByText('أدخل اسمك الأول.')).toBeTruthy();
  });

  it('«تغيير كلمة المرور» signs out and opens recovery with the phone filled in (G1)', async () => {
    signInAs(SAMER);
    const { user, router } = renderApp('/account/profile');
    await user.click(await screen.findByRole('button', { name: /تغيير كلمة المرور/ }));
    await waitFor(() => expect(currentPath(router)).toBe('/forgot-password'));
    expect(await screen.findByDisplayValue(SAMER)).toBeTruthy();
    expect(useAuthStore.getState().token).toBeNull();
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
