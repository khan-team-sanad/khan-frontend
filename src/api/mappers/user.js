import { authTokensSchema, backendUserSchema, unwrap, userSchema } from '@/schemas/api/auth';
import { parseResponse } from './parse';

/**
 * User and session mappers on the backend's contract (P10, contract-diff.md §2 auth).
 *
 * @typedef {{ id: string | number, phone: string, fullName: string | null, firstName: string | null, lastName: string | null, role: string }} User
 * @typedef {{ token: string, refreshToken: string | null, user: User | null }} AuthTokens
 */

/** +9639XXXXXXXX or 009639XXXXXXXX → 09XXXXXXXX (the backend accepts all three). */
export function toLocalPhone(phone) {
  const p = String(phone ?? '').replace(/[\s-]/g, '');
  if (p.startsWith('+963')) return `0${p.slice(4)}`;
  if (p.startsWith('00963')) return `0${p.slice(5)}`;
  return p;
}

/** First and last name joined, or null. */
function joinName(first, last) {
  const name = [first, last]
    .map((s) => (typeof s === 'string' ? s.trim() : ''))
    .filter(Boolean)
    .join(' ');
  return name || null;
}

/**
 * The user as the session keeps it. Accepts fullName or firstName + lastName, a `data`
 * envelope, any phone form and a lower-case role; the result is checked strictly (R2).
 * @returns {User}
 */
export function mapUser(data) {
  const raw = parseResponse(backendUserSchema, unwrap(data), 'user');
  const user = parseResponse(
    userSchema,
    {
      id: raw.id,
      phone: toLocalPhone(raw.phone),
      fullName: raw.fullName?.trim() || joinName(raw.firstName, raw.lastName),
      // The live /users/me sends the two names apart (2026-12-05); the profile edits them so.
      firstName: raw.firstName?.trim() || null,
      lastName: raw.lastName?.trim() || null,
      role: String(raw.role).toUpperCase(),
    },
    'user',
  );
  return {
    id: user.id,
    phone: user.phone,
    fullName: user.fullName,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    role: user.role,
  };
}

/**
 * Login or verify response: { accessToken, refreshToken, user? }, possibly inside `data`.
 * `user` is null when the backend does not send it (OQ-44); the service then fetches it.
 * @returns {AuthTokens}
 */
export function mapAuthTokens(data) {
  const parsed = parseResponse(authTokensSchema, unwrap(data), 'authTokens');
  return {
    token: parsed.accessToken ?? parsed.token,
    refreshToken: parsed.refreshToken ?? null,
    user: parsed.user ? mapUser(parsed.user) : null,
  };
}

/** True when a verify-otp response carries a session (the backend may sign in at once). */
export function hasTokens(data) {
  const body = unwrap(data);
  return Boolean(body && typeof body === 'object' && (body.accessToken || body.token));
}

/**
 * Last resort for OQ-44: the user from a JWT's payload (not verified; the server stays the
 * judge on every request). Returns null for an opaque token or a payload without a role.
 * @returns {User | null}
 */
export function userFromToken(token) {
  try {
    const part = String(token).split('.')[1];
    if (!part) return null;
    const json = globalThis.atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    const bytes = Uint8Array.from(json, (c) => c.charCodeAt(0));
    const payload = JSON.parse(new globalThis.TextDecoder().decode(bytes));
    if (!payload?.role) return null;
    return mapUser({
      ...payload,
      id: payload.id ?? payload.userId ?? payload.sub,
      phone: payload.phone ?? '',
    });
  } catch {
    return null;
  }
}
