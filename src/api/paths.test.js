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
    expect(endpoints.technician.accept(9)).toBe('/technician-requests/9/accept');
    expect(endpoints.admin.unitStatus(4)).toBe('/admin/tool-units/4/status');
    expect(endpoints.admin.assignmentPay).toBe('/admin/technician-assignments/pay');
    expect(endpoints.admin.paymentSummary).toBe('/payments/summary');
    // The backend's admin paths (khan-api collection, P10).
    expect(endpoints.admin.toolImages(1)).toBe('/admin/tool-images/1');
    expect(endpoints.admin.toolImage(2)).toBe('/admin/tool-images/2');
    expect(endpoints.admin.toolImagePrimary(2)).toBe('/admin/tool-images/2/primary');
    expect(endpoints.admin.unit(5)).toBe('/admin/tool-units/5');
    expect(endpoints.admin.userBlock(3)).toBe('/admin/users/3/block');
    expect(endpoints.admin.userUnban(3)).toBe('/admin/users/3/unban');
    expect(endpoints.admin.packageTool(1, 4)).toBe('/admin/packages/1/tools/4');
    expect(endpoints.admin.setting('PRICE_PER_KM')).toBe('/admin/settings/PRICE_PER_KM');
  });
});

describe('query keys', () => {
  it('builds stable array keys for every entry', () => {
    const keys = collect(qk);
    for (const key of keys) {
      expect(Array.isArray(key)).toBe(true);
      expect(key.length).toBeGreaterThan(0);
    }
    expect(qk.cart).toEqual(['cart']);
    expect(qk.admin.settings).toEqual(['admin', 'settings']);
  });
});
