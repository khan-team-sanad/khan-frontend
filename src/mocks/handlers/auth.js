import { http } from 'msw';
import { db } from '../db';
import { mockClock } from '../devState';
import { MOCK_ENV } from '../mockEnv';
import {
  PHONE_PATTERN,
  hashPassword,
  otpRetryAfterSeconds,
  passwordMatches,
  passwordProblem,
  randomToken,
  toLocalPhone,
} from '../rules/auth';
import { authenticate, publicUser, readJson } from './guard';
import { API, error, json, withMockBehaviour } from './respond';

/**
 * Auth and account on the BACKEND's contract (P10, Postman collection 2026-12-02;
 * contract-diff.md §2 auth). Shapes the collection does not show are the mock's best guess
 * (OQ-44): login and verify-otp return { accessToken, refreshToken, user }.
 * Unlike the real backend for now (OQ-43), errors keep a `code`, so the UI's special cases
 * stay testable. The mock "SMS" always sends MOCK_ENV.otp.fixedCode (shown in /dev/mock).
 */

function phoneError() {
  return error(400, 'VALIDATION_ERROR', 'رقم الموبايل غير صحيح.', {
    phone: 'رقم الهاتف يجب أن يبدأ بـ 09 أو +9639 أو 009639 ويتبعه 8 أرقام',
  });
}

/** The JSON body with the phone in its 09… form: every accepted form finds one account. */
async function readBody(request) {
  const body = await readJson(request);
  if (typeof body.phone === 'string') body.phone = toLocalPhone(body.phone.trim());
  return body;
}

function findUserByPhone(phone) {
  return db.find('users', (u) => u.phone === phone);
}

/** A session with an access token and a refresh token (OQ-39). */
function createSession(user) {
  const session = {
    token: randomToken('tok'),
    refreshToken: randomToken('ref'),
    userId: user.id,
    createdAt: mockClock.iso(),
  };
  db.insert('sessions', session);
  return session;
}

function tokensFor(user) {
  const s = createSession(user);
  return { accessToken: s.token, refreshToken: s.refreshToken, user: publicUser(user) };
}

/** The active (unused, latest) code for a phone and purpose. */
function latestOtp(phone, purpose) {
  const rows = db.filter(
    'otpRequests',
    (r) => r.phone === phone && r.purpose === purpose && !r.verifiedAt,
  );
  return rows[rows.length - 1] ?? null;
}

/** 429 with retryAfterSeconds when the phone asked for too many codes (G11), else null. */
function rateLimited(phone) {
  const retryAfterSeconds = otpRetryAfterSeconds(
    db.filter('otpRequests', (r) => r.phone === phone),
    mockClock.nowMs(),
  );
  if (retryAfterSeconds <= 0) return null;
  return json(
    {
      code: 'OTP_RATE_LIMITED',
      message: 'طلبت رسائل كثيرة. انتظر قليلاً ثم أعد المحاولة.',
      retryAfterSeconds,
    },
    { status: 429 },
  );
}

function sendCode(phone, purpose, pending = null) {
  const now = mockClock.nowMs();
  db.insert('otpRequests', {
    phone,
    purpose,
    code: MOCK_ENV.otp.fixedCode,
    attempts: 0,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + MOCK_ENV.otp.ttlMinutes * 60_000).toISOString(),
    verifiedAt: null,
    pending,
  });
}

/**
 * Checks a typed code against the latest one (expiry, attempts, value).
 * @returns {{ otp: object } | { response: Response }}
 */
function checkCode(phone, purpose, code) {
  const otp = latestOtp(phone, purpose);
  if (!otp || Date.parse(otp.expiresAt) < mockClock.nowMs()) {
    return {
      response: error(400, 'OTP_EXPIRED', 'انتهت صلاحية كود التحقق. اطلب كوداً جديداً.'),
    };
  }
  const tooMany = () =>
    error(429, 'OTP_ATTEMPTS_EXCEEDED', 'تجاوزت عدد المحاولات المسموح. اطلب كوداً جديداً.');
  if (otp.attempts >= MOCK_ENV.otp.maxAttempts) return { response: tooMany() };
  if (String(code ?? '') !== otp.code) {
    const attempts = otp.attempts + 1;
    db.update('otpRequests', otp.id, { attempts });
    if (attempts >= MOCK_ENV.otp.maxAttempts) return { response: tooMany() };
    return { response: error(400, 'OTP_INVALID', 'كود التحقق غير صحيح.') };
  }
  db.update('otpRequests', otp.id, { verifiedAt: mockClock.iso() });
  return { otp };
}

const nameOf = (value) => (typeof value === 'string' ? value.trim().slice(0, 50) : '');

export const authHandlers = [
  // Registration, step 1: details first, then the code is texted (OQ-38).
  http.post(
    `${API}/auth/register`,
    withMockBehaviour(async ({ request }) => {
      const body = await readBody(request);
      const firstName = nameOf(body.firstName);
      const lastName = nameOf(body.lastName);
      if (!firstName || !lastName) {
        return error(400, 'VALIDATION_ERROR', 'أدخل الاسم الأول واسم العائلة.', {
          ...(firstName ? {} : { firstName: 'أدخل اسمك الأول.' }),
          ...(lastName ? {} : { lastName: 'أدخل اسم العائلة.' }),
        });
      }
      if (!PHONE_PATTERN.test(body.phone ?? '')) return phoneError();
      const problem = passwordProblem(body.password);
      if (problem) return error(400, 'VALIDATION_ERROR', problem, { password: problem });
      if (findUserByPhone(body.phone)) {
        return error(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجّل مسبقاً.');
      }
      const limited = rateLimited(body.phone);
      if (limited) return limited;
      sendCode(body.phone, 'REGISTER', {
        firstName,
        lastName,
        passwordHash: hashPassword(body.password),
      });
      return json({ message: 'أرسلنا كود التحقق إلى رقمك.' }, { status: 201 });
    }),
  ),

  // Registration, step 2: the code activates the account and signs in.
  http.post(
    `${API}/auth/verify-otp`,
    withMockBehaviour(async ({ request }) => {
      const { phone, otp: code } = await readBody(request);
      if (!PHONE_PATTERN.test(phone ?? '')) return phoneError();
      const checked = checkCode(phone, 'REGISTER', code);
      if (checked.response) return checked.response;
      if (findUserByPhone(phone)) {
        return error(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجّل مسبقاً.');
      }
      const { firstName, lastName, passwordHash } = checked.otp.pending;
      const user = db.insert('users', {
        fullName: `${firstName} ${lastName}`,
        firstName,
        lastName,
        phone,
        passwordHash,
        role: 'CUSTOMER',
        isBanned: false,
        createdAt: mockClock.iso(),
      });
      return json(tokensFor(user));
    }),
  ),

  http.post(
    `${API}/auth/login`,
    withMockBehaviour(async ({ request }) => {
      const { phone, password } = await readBody(request);
      const user = findUserByPhone(phone ?? '');
      if (!user || !passwordMatches(user, password)) {
        return error(401, 'INVALID_CREDENTIALS', 'رقم الهاتف أو كلمة المرور غير صحيحة');
      }
      if (user.isBanned) return error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.');
      return json(tokensFor(user));
    }),
  ),

  // OQ-39: a new access token for a valid refresh token.
  http.post(
    `${API}/auth/refresh`,
    withMockBehaviour(async ({ request }) => {
      const { token } = await readJson(request);
      const session = db.find('sessions', (s) => s.refreshToken && s.refreshToken === token);
      const user = session ? db.findById('users', session.userId) : null;
      if (!session || !user) return error(401, 'UNAUTHORIZED', 'انتهت جلستك. سجّل الدخول من جديد.');
      if (user.isBanned) return error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.');
      const accessToken = randomToken('tok');
      db.update('sessions', session.id, { token: accessToken });
      return json({ accessToken, refreshToken: session.refreshToken });
    }),
  ),

  // Recovery, step 1. An unknown number gets the same answer, so accounts are not revealed.
  http.post(
    `${API}/auth/forgot-password`,
    withMockBehaviour(async ({ request }) => {
      const { phone } = await readBody(request);
      if (!PHONE_PATTERN.test(phone ?? '')) return phoneError();
      const limited = rateLimited(phone);
      if (limited) return limited;
      if (findUserByPhone(phone)) sendCode(phone, 'RESET');
      return json({ message: 'إن كان الرقم مسجّلاً فسيصله كود التحقق.' });
    }),
  ),

  // Recovery, step 2: the code is checked together with the new password.
  http.post(
    `${API}/auth/reset-password`,
    withMockBehaviour(async ({ request }) => {
      const { phone, otp: code, newPassword } = await readBody(request);
      if (!PHONE_PATTERN.test(phone ?? '')) return phoneError();
      const problem = passwordProblem(newPassword);
      if (problem) return error(400, 'VALIDATION_ERROR', problem, { password: problem });
      const checked = checkCode(phone, 'RESET', code);
      if (checked.response) return checked.response;
      const user = findUserByPhone(phone);
      if (!user) return error(400, 'OTP_EXPIRED', 'انتهت صلاحية التحقق. ابدأ من جديد.');
      db.transaction((tx) => {
        tx.update('users', user.id, { passwordHash: hashPassword(newPassword) });
        // Changing the password signs the user out everywhere.
        tx.remove('sessions', (s) => s.userId === user.id);
      });
      return json({ message: 'تم تغيير كلمة المرور.' });
    }),
  ),

  // Revoke the session. Always succeeds, so a repeated or late call is harmless.
  http.post(
    `${API}/auth/logout`,
    withMockBehaviour(({ request }) => {
      const header = request.headers.get('authorization') ?? '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      if (token) db.remove('sessions', (s) => s.token === token);
      return json({ message: 'تم تسجيل الخروج.' });
    }),
  ),

  // OQ-44: guessed path; the collection has no "who am I".
  http.get(
    `${API}/users/me`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request);
      if (auth.response) return auth.response;
      return json(publicUser(auth.user));
    }),
  ),

  http.patch(
    `${API}/users`,
    withMockBehaviour(async ({ request }) => {
      const auth = authenticate(request);
      if (auth.response) return auth.response;
      const body = await readJson(request);
      const fields = {};
      for (const key of ['firstName', 'lastName']) {
        const v = typeof body[key] === 'string' ? body[key].trim() : '';
        if (!v) fields[key] = 'هذا الحقل مطلوب.';
        else if (v.length > 100) fields[key] = 'الاسم 100 حرف على الأكثر.';
      }
      if (Object.keys(fields).length) {
        return error(400, 'VALIDATION_ERROR', Object.values(fields)[0], fields);
      }
      const firstName = body.firstName.trim();
      const lastName = body.lastName.trim();
      const user = db.update('users', auth.user.id, {
        firstName,
        lastName,
        fullName: `${firstName} ${lastName}`,
      });
      return json(publicUser(user));
    }),
  ),
];
