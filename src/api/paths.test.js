import { describe, expect, it } from 'vitest';
import { endpoints } from './endpoints';
import { qk } from './queryKeys';

/** Calls every path builder: each must return an /-rooted path without unfilled ":params". */
function collect(node, out = []) {
  for (const value of Object.values(node)) {
    if (typeof value === 'string' || Array.isArray(value)) out.push(value);
    else if (typeof value === 'function') out.push(value(7, 8));
    else if (value && typeof value === 'object') collect(value, out);
  }
  return out;
}

describe('endpoints', () => {
  const all = collect(endpoints);

  it('produces rooted paths without placeholders', () => {
    expect(all.length).toBeGreaterThan(50);
    for (const path of all) {
      expect(path.startsWith('/')).toBe(true);
      expect(path).not.toContain(':');
      expect(path).not.toContain('/api/v1');
    }
  });

  it('matches the contract paths', () => {
    expect(endpoints.technician.accept(9)).toBe('/technician/requests/9/accept');
    expect(endpoints.admin.unitAffectedBookings(4)).toBe('/admin/units/4/affected-bookings');
    expect(endpoints.admin.toolImage(1, 2)).toBe('/admin/tools/1/images/2');
    expect(endpoints.admin.userBan(3)).toBe('/admin/users/3/ban');
  });
});

describe('query keys', () => {
  it('builds stable array keys for every entry', () => {
    const keys = collect(qk);
    for (const key of keys) {
      expect(Array.isArray(key)).toBe(true);
      expect(key.length).toBeGreaterThan(0);
    }
    expect(qk.quote({ a: 1 })).toEqual(['quote', { a: 1 }]);
    expect(qk.admin.settings).toEqual(['admin', 'settings']);
  });
});
