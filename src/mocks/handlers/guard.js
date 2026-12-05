import { db } from '../db';
import { error } from './respond';

/** The payload of a JWT, unverified, or null for anything else. */
function jwtPayload(token) {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = globalThis.atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(
      new globalThis.TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0))),
    );
  } catch {
    return null;
  }
}

/** +9639… / 009639… → 09… */
const localPhone = (p) =>
  String(p ?? '')
    .replace(/^\+963/, '0')
    .replace(/^00963/, '0');

/**
 * P10.3 bridge: while auth runs on the real backend and other domains stay mocked, the
 * token is the backend's JWT. Map it to a mock user with the same phone, or else the first
 * mock user with the same role, so the mocked screens keep working for that role.
 */
function userFromBackendToken(token) {
  const payload = jwtPayload(token);
  if (!payload) return null;
  const phone = localPhone(payload.phone);
  const role = String(payload.role ?? '').toUpperCase();
  return (
    (phone && db.find('users', (u) => u.phone === phone)) ||
    (role && db.find('users', (u) => u.role === role && !u.isBanned)) ||
    null
  );
}

/**
 * Resolves the bearer token to a user, like the backend auth middleware.
 * Returns { user } or { response } with the error to send (401, 403 USER_BANNED, 403 FORBIDDEN).
 *
 * @param {Request} request
 * @param {readonly string[]} [roles] allowed roles; omit for any signed-in user
 */
export function authenticate(request, roles) {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const session = token ? db.find('sessions', (s) => s.token === token) : null;
  const user = session
    ? db.findById('users', session.userId)
    : token
      ? userFromBackendToken(token)
      : null;
  if (!user) return { response: error(401, 'UNAUTHORIZED', 'انتهت جلستك. سجّل الدخول من جديد.') };
  if (user.isBanned) return { response: error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.') };
  if (roles && !roles.includes(user.role)) {
    return { response: error(403, 'FORBIDDEN', 'لا تملك صلاحية تنفيذ هذا الإجراء.') };
  }
  return { user };
}

/** Public shape of a user (never the password hash). */
export function publicUser(user) {
  const [first = '', ...rest] = String(user.fullName ?? '')
    .trim()
    .split(/\s+/);
  return {
    id: user.id,
    // Like the live /users/me (2026-12-05): the two names apart, no fullName.
    firstName: user.firstName ?? (first || null),
    lastName: user.lastName ?? (rest.join(' ') || null),
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

/** Reads a JSON body; returns {} for an empty or invalid body. */
export async function readJson(request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body : {};
  } catch {
    return {};
  }
}
