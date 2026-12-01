import { db } from '../db';
import { error } from './respond';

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
  const user = session ? db.findById('users', session.userId) : null;
  if (!user) return { response: error(401, 'UNAUTHORIZED', 'انتهت جلستك. سجّل الدخول من جديد.') };
  if (user.isBanned) return { response: error(403, 'USER_BANNED', 'تم إيقاف هذا الحساب.') };
  if (roles && !roles.includes(user.role)) {
    return { response: error(403, 'FORBIDDEN', 'لا تملك صلاحية تنفيذ هذا الإجراء.') };
  }
  return { user };
}

/** Public shape of a user (never the password hash). */
export function publicUser(user) {
  return {
    id: user.id,
    phone: user.phone,
    fullName: user.fullName ?? null,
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
