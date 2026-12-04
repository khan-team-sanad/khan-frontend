import { describe, expect, it } from 'vitest';
import { mapAdminTool, mapUnit } from './admin';

// The live backend's shape for GET /admin/tools/:id once an owner is linked to a unit:
// the owner's share is a Prisma Decimal, which arrives as a string.
const tool = {
  id: 5,
  name: 'منشار',
  hourlyPrice: 15,
  dailyPrice: 240,
  depositAmount: 1000,
  technicianFee: 0,
  description: null,
  safetyVideoUrl: null,
  isActive: true,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
  category: { id: 1, name: 'أدوات كهربائية' },
  images: [],
  units: [
    {
      id: 10,
      code: 'S01',
      status: 'AVAILABLE',
      ownerCommissionRate: null,
      owner: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 12,
      code: 'S03',
      status: 'AVAILABLE',
      ownerCommissionRate: '50',
      owner: { id: 7, firstName: 'ليلى', lastName: 'م', phone: '0911111111' },
      createdAt: '2026-12-01T10:00:00.000Z',
    },
  ],
  packageTools: [],
};

describe('admin tool mapper', () => {
  it('accepts an owner share sent as a Decimal string and returns a number', () => {
    const view = mapAdminTool(tool);
    const owned = view.units.find((u) => u.code === 'S03');
    expect(owned.ownerCommissionRate).toBe(50);
    expect(view.units.find((u) => u.code === 'S01').ownerCommissionRate).toBeNull();
  });

  it('still accepts a numeric share', () => {
    expect(mapUnit({ ...tool.units[1], ownerCommissionRate: 40 }, 5).ownerCommissionRate).toBe(40);
  });

  it('rejects a share that is not a number', () => {
    expect(() => mapUnit({ ...tool.units[1], ownerCommissionRate: 'abc' }, 5)).toThrow();
  });
});
