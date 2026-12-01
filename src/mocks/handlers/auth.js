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
} from '../rules/auth';
import { authenticate, publicUser, readJson } from './guard';
import { API, error, json, noContent, withMockBehaviour } from './respond';

/**
 * Auth and account endpoints (docs/api-contract.md §3.1; C43, C67, G1, G2, G11).
 * The mock "SMS" always sends MOCK_ENV.otp.fixedCode (shown in /dev/mock).
 */
const PURPOSES = ['REGISTER', 'RESET'];
const OTP_TOKEN_TTL_MS = 10 * 60_000;

function phoneError() {
  return error(422, 'VALIDATION_ERROR', 'رقم الموبايل غير صحيح.', {
    phone: 'أدخل رقماً يبدأ بـ 09 من 10 أرقام.',
  });
}

function findUserByPhone(phone) {
  return db.find('users', (u) => u.phone === phone);
}

function createSession(user) {
  const token = randomToken('tok');
  db.insert('sessions', { token, userId: user.id, createdAt: mockClock.iso() });
  return token;
}

/** The active (unused, latest) code for a phone and purpose. */
function latestOtp(phone, purpose) {
  const rows = db.filter(
    'otpRequests',
    (r) => r.phone === phone && r.purpose === purpose && !r.verifiedAt,
  );
  return rows[rows.length - 1] ?? null;
}

/** Consumes a verified otpToken; returns the row or null when missing, used or expired. */
function consumeOtpToken(otpToken, purpose) {
  const row = db.find('otpRequests', (r) => r.otpToken === otpToken && r.purpose === purpose);
  if (!row || row.tokenUsedAt || Date.parse(row.tokenExpiresAt) < mockClock.nowMs()) return null;
  db.update('otpRequests', row.id, { tokenUsedAt: mockClock.iso() });
  return row;
}

export const authHandlers = [
  http.post(
    `${API}/auth/otp/request`,
    withMockBehaviour(async ({ request }) => {
      const { phone, purpose } = await readJson(request);
      if (!PHONE_PATTERN.test(phone ?? '')) return phoneError();
      if (!PURPOSES.includes(purpose)) return error(422, 'VALIDATION_ERROR', 'غرض غير صالح.');

      const existing = findUserByPhone(phone);
      if (purpose === 'REGISTER' && existing) {
        return error(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجّل مسبقاً.');
      }

      const now = mockClock.nowMs();
      const retryAfterSeconds = otpRetryAfterSeconds(
        db.filter('otpRequests', (r) => r.phone === phone),
        now,
      );
      if (retryAfterSeconds > 0) {
        return json(
          {
            code: 'OTP_RATE_LIMITED',
            message: 'طلبت رسائل كثيرة. انتظر قليلاً ثم أعد المحاولة.',
            retryAfterSeconds,
          },
          { status: 429 },
        );
      }

      // RESET for an unknown number: answer 204 without sending, so accounts are not revealed.
      if (purpose === 'RESET' && !existing) return noContent();

      db.insert('otpRequests', {
        phone,
        purpose,
        code: MOCK_ENV.otp.fixedCode,
        attempts: 0,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + MOCK_ENV.otp.ttlMinutes * 60_000).toISOString(),
        verifiedAt: null,
        otpToken: null,
        tokenExpiresAt: null,
        tokenUsedAt: null,
      });
      return noContent();
    }),
  ),

  http.post(
    `${API}/auth/otp/verify`,
    withMockBehaviour(async ({ request }) => {
      const { phone, code, purpose } = await readJson(request);
      if (!PHONE_PATTERN.test(phone ?? '')) return phoneError();
      const otp = latestOtp(phone, purpose);
      if (!otp || Date.parse(otp.expiresAt) < mockClock.nowMs()) {
        return error(422, 'OTP_EXPIRED', 'انتهت صلاحية كود التحقق. اطلب كوداً جديداً.');
      }
      if (otp.attempts >= MOCK_ENV.otp.maxAttempts) {
        return error(
          429,
          'OTP_ATTEMPTS_EXCEEDED',
          'تجاوزت عدد المحاولات المسموح. اطلب كوداً جديداً.',
        );
      }
      if (String(code ?? '') !== otp.code) {
        const attempts = otp.attempts + 1;
        db.update('otpRequests', otp.id, { attempts });
        if (attempts >= MOCK_ENV.otp.maxAttempts) {
          return error(
            429,
            'OTP_ATTEMPTS_EXCEEDED',
            'تجاوزت عدد المحاولات المسموح. اطلب كوداً جديداً.',
          );
        }
        return error(422, 'OTP_INVALID', 'كود التحقق غير صحيح.');
      }
      const otpToken = randomToken('otp');
      db.update('otpRequests', otp.id, {
        verifiedAt: mockClock.iso(),
        otpToken,
        tokenExpiresAt: new Date(mockClock.nowMs() + OTP_TOKEN_TTL_MS).toISOString(),
      });
      return json({ otpToken });
    }),
  ),

  http.post(
    `${API}/auth/register`,
    withMockBehaviour(async ({ request }) => {
      const { otpToken, password, fullName } = await readJson(request);
      const problem = passwordProblem(password);
      if (problem) return error(422, 'VALIDATION_ERROR', problem, { password: problem });
      const otp = consumeOtpToken(otpToken, 'REGISTER');
      if (!otp) return error(422, 'OTP_EXPIRED', 'انتهت صلاحية التحقق. ابدأ التسجيل من جديد.');
      if (findUserByPhone(otp.phone))
        return error(409, 'PHONE_ALREADY_REGISTERED', 'هذا الرقم مسجّل مسبقاً.');

      const name =
        typeof fullName === 'string' && fullName.trim() ? fullName.trim().slice(0, 100) : null;
      const user = db.insert('users', {
        fullName: name,
        phone: otp.phone,
        passwordHash: hashPassword(password),
        role: 'CUSTOMER',
        isBanned: false,
        createdAt: mockClock.iso(),
      });
      return json({ token: createSession(user), user: publicUser(user) }, { status: 201 });
    }),
  ),

  http.post(
    `${API}/auth/login`,
    withMockBehaviour(async ({ request }) => {
      const { phone, password } = await readJson(request);
      const user = findUserByPhone(phone ?? '');
      if (!user || !passwordMatches(user, password)) {
        return error(401, 'INVALID_CREDENTIALS', 'رقم الموبايل أو كلمة السر غير صحيحة.');
      }
      if (user.isBanned) return error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.');
      return json({ token: createSession(user), user: publicUser(user) });
    }),
  ),

  http.post(
    `${API}/auth/password/reset`,
    withMockBehaviour(async ({ request }) => {
      const { otpToken, password } = await readJson(request);
      const problem = passwordProblem(password);
      if (problem) return error(422, 'VALIDATION_ERROR', problem, { password: problem });
      const otp = consumeOtpToken(otpToken, 'RESET');
      if (!otp) return error(422, 'OTP_EXPIRED', 'انتهت صلاحية التحقق. ابدأ من جديد.');
      const user = findUserByPhone(otp.phone);
      if (!user) return error(422, 'OTP_EXPIRED', 'انتهت صلاحية التحقق. ابدأ من جديد.');
      db.transaction((tx) => {
        tx.update('users', user.id, { passwordHash: hashPassword(password) });
        // Changing the password signs the user out everywhere.
        tx.remove('sessions', (s) => s.userId === user.id);
      });
      return noContent();
    }),
  ),

  // OQ-33 (provisional): revoke the token. Always 204, so a repeated or late call is harmless.
  http.post(
    `${API}/auth/logout`,
    withMockBehaviour(({ request }) => {
      const header = request.headers.get('authorization') ?? '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      if (token) db.remove('sessions', (s) => s.token === token);
      return noContent();
    }),
  ),

  http.get(
    `${API}/me`,
    withMockBehaviour(({ request }) => {
      const auth = authenticate(request);
      if (auth.response) return auth.response;
      return json(publicUser(auth.user));
    }),
  ),

  http.patch(
    `${API}/me`,
    withMockBehaviour(async ({ request }) => {
      const auth = authenticate(request);
      if (auth.response) return auth.response;
      const { fullName } = await readJson(request);
      if (fullName !== null && typeof fullName !== 'string') {
        return error(422, 'VALIDATION_ERROR', 'الاسم غير صالح.', { fullName: 'الاسم غير صالح.' });
      }
      const name = typeof fullName === 'string' ? fullName.trim() : '';
      if (name.length > 100) {
        return error(422, 'VALIDATION_ERROR', 'الاسم طويل جداً.', {
          fullName: 'الاسم 100 حرف على الأكثر.',
        });
      }
      const user = db.update('users', auth.user.id, { fullName: name || null });
      return json(publicUser(user));
    }),
  ),
];
