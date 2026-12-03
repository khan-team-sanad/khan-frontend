import { describe, expect, it } from 'vitest';
import { ERROR_CODE } from '@/api/errors';
import {
  mapCategories,
  mapConfigPublic,
  mapPackage,
  mapPackageList,
  mapToolDetails,
  mapToolList,
} from './catalog';

const card = {
  id: 1,
  name: 'مثقب',
  categoryId: 1,
  primaryImageUrl: null,
  hourlyPrice: 15,
  dailyPrice: 240,
};

describe('catalog mappers (R2)', () => {
  it('maps a tool list, renames the image and adds the page count', () => {
    const list = mapToolList({ items: [card], page: 2, pageSize: 12, total: 25 });
    expect(list.items[0]).toEqual({
      id: 1,
      name: 'مثقب',
      categoryId: 1,
      imageUrl: null,
      hourlyPrice: 15,
      dailyPrice: 240,
      availability: null,
    });
    expect(list).toMatchObject({ page: 2, pageSize: 12, total: 25, pageCount: 3 });
  });

  it('passes the server status now through, null when absent (OQ-37)', () => {
    const list = mapToolList({
      items: [
        { ...card, availability: { status: 'RENTED', availableAt: '2026-12-01T13:00:00Z' } },
        { ...card, id: 2, availability: { status: 'AVAILABLE' } },
      ],
      page: 1,
      pageSize: 12,
      total: 2,
    });
    expect(list.items[0].availability).toEqual({
      status: 'RENTED',
      availableAt: '2026-12-01T13:00:00Z',
    });
    expect(list.items[1].availability).toEqual({ status: 'AVAILABLE', availableAt: null });
  });

  it('rejects an unknown status (R2)', () => {
    expect(() =>
      mapToolList({
        items: [{ ...card, availability: { status: 'BUSY' } }],
        page: 1,
        pageSize: 12,
        total: 1,
      }),
    ).toThrow();
  });

  it('keeps amounts exactly as sent (R3)', () => {
    const list = mapToolList({
      items: [{ ...card, hourlyPrice: 12.75, dailyPrice: 237.5 }],
      page: 1,
      pageSize: 12,
      total: 1,
    });
    expect(list.items[0]).toMatchObject({ hourlyPrice: 12.75, dailyPrice: 237.5 });
  });

  it('orders tool images primary first (P3.4)', () => {
    const tool = mapToolDetails({
      ...card,
      description: null,
      images: [
        { id: 1, url: 'a', isPrimary: false },
        { id: 2, url: 'b', isPrimary: true },
      ],
      depositAmount: 1000,
      protectionFee: 50,
      safetyVideoUrl: null,
    });
    expect(tool.images.map((i) => i.url)).toEqual(['b', 'a']);
    expect(tool.consultPhone).toBeNull();
  });

  it('rejects a response that breaks the contract', () => {
    expect(() => mapToolList({ items: [{ id: 1 }], page: 1, pageSize: 12, total: 1 })).toThrow(
      expect.objectContaining({ code: ERROR_CODE.INVALID_RESPONSE }),
    );
  });

  it('maps config, categories and packages', () => {
    const config = mapConfigPublic({
      customerCancelWindowMinutes: 15,
      hq: { lat: 33.5, lng: 36.3, addressText: 'دمشق' },
    });
    expect(config).toMatchObject({ consultPhone: null, maxAdvanceDays: null });

    expect(mapCategories([{ id: 1, name: 'سلالم', description: null }])).toHaveLength(1);

    const pkg = {
      id: 1,
      name: 'تركيب رفوف',
      description: null,
      imageUrl: null,
      hourlyPrice: 22,
      dailyPrice: 350,
      tools: [{ id: 1, name: 'مثقب' }],
    };
    expect(mapPackage(pkg)).toEqual(pkg);
    expect(mapPackageList({ items: [pkg], page: 1, pageSize: 12, total: 1 }).pageCount).toBe(1);
    expect(() => mapPackage({ ...pkg, tools: [] })).toThrow();
  });
});
