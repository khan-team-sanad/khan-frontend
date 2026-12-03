import { describe, expect, it } from 'vitest';
import { authenticate } from './handlers/guard';

function jwt(payload) {
  const b64 = (o) =>
    globalThis
      .btoa(String.fromCharCode(...new globalThis.TextEncoder().encode(JSON.stringify(o))))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  return `${b64({ alg: 'HS256' })}.${b64(payload)}.sig`;
}

const request = (token) =>
  new globalThis.Request('http://localhost/api/v1/bookings', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

describe('mock guard: backend token bridge (P10.3)', () => {
  it('maps a backend JWT to the mock user with the same phone', () => {
    const { user } = authenticate(request(jwt({ sub: 99, phone: '+963933333333', role: 'OWNER' })));
    expect(user).toMatchObject({ phone: '0933333333', role: 'OWNER' });
  });

  it('falls back to a mock user with the same role when the phone is unknown', () => {
    const { user } = authenticate(request(jwt({ sub: 99, phone: '0999999999', role: 'admin' })));
    expect(user).toMatchObject({ role: 'ADMIN' });
  });

  it('still refuses an unknown opaque token, and checks the role', () => {
    expect(authenticate(request('tok_unknown')).response.status).toBe(401);
    const forbidden = authenticate(request(jwt({ phone: '0911111111', role: 'CUSTOMER' })), [
      'ADMIN',
    ]);
    expect(forbidden.response.status).toBe(403);
  });
});
