import { describe, expect, it } from 'vitest';
import { landingPathFor, postLoginPath } from './landing';

describe('post-login destination (P2.5)', () => {
  it('uses a safe ?next=', () => {
    expect(postLoginPath('/account/profile', 'CUSTOMER')).toBe('/account/profile');
  });

  it('falls back to the landing page for unsafe or auth targets', () => {
    expect(postLoginPath('https://evil.example', 'CUSTOMER')).toBe('/');
    expect(postLoginPath('/login?next=/x', 'CUSTOMER')).toBe('/');
    expect(postLoginPath('/register', 'CUSTOMER')).toBe('/');
    expect(postLoginPath(null, 'ADMIN')).toBe(landingPathFor('ADMIN'));
  });
});
