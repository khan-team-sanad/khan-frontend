import { describe, expect, it } from 'vitest';
import { ERROR_CODE } from '@/api/errors';
import { mediaUrl } from '@/api/media';
import { mapCategories, mapPackage, mapPackageList, mapToolDetails, mapToolList } from './catalog';

/** A tool row as the backend sends it (khan-api, P10). */
const row = {
  id: 1,
  name: 'مثقب',
  hourlyPrice: 15,
  dailyPrice: 240,
  depositAmount: 1000,
  technicianFee: 500,
  category: { id: 3, name: 'أدوات كهربائية' },
  images: [{ id: 7, imageUrl: 'uploads/tools/images/a.png' }],
};

const pkg = {
  id: 1,
  name: 'تركيب رفوف',
  description: null,
  imageUrl: 'uploads/packages/p.png',
  hourlyPrice: 22,
  dailyPrice: 350,
  packageTools: [{ quantity: 2, tool: { id: 1, name: 'مثقب', images: [] } }],
};

describe('catalog mappers (R2, P10)', () => {
  it('maps a tool list: category id from the nested category, image URL prefixed', () => {
    const list = mapToolList({ items: [row], total: 25, totalPages: 3 }, { page: 2, pageSize: 12 });
    expect(list.items[0]).toEqual({
      id: 1,
      name: 'مثقب',
      categoryId: 3,
      imageUrl: mediaUrl('uploads/tools/images/a.png'),
      hourlyPrice: 15,
      dailyPrice: 240,
      depositAmount: 1000,
      availability: null,
    });
    expect(list).toMatchObject({ page: 2, pageSize: 12, total: 25, pageCount: 3 });
  });

  it('keeps one page when the list is empty', () => {
    expect(mapToolList({ items: [], total: 0, totalPages: 0 }).pageCount).toBe(1);
  });

  it('passes the server status now through, null when absent (OQ-37)', () => {
    const list = mapToolList({
      items: [
        { ...row, availabilityStatus: 'RENTED', availableAt: '2026-12-01T13:00:00Z' },
        { ...row, id: 2, availabilityStatus: 'AVAILABLE' },
      ],
      total: 2,
      totalPages: 1,
    });
    expect(list.items[0].availability).toEqual({
      status: 'RENTED',
      availableAt: '2026-12-01T13:00:00Z',
      bookable: false,
    });
    expect(list.items[1].availability).toEqual({
      status: 'AVAILABLE',
      availableAt: null,
      bookable: true,
    });
  });

  it('no free copy now (held in another cart or booked) reads «غير متاحة», not bookable', () => {
    const list = mapToolList({
      items: [
        { ...row, availabilityStatus: 'AVAILABLE', availableCount: 0, inCartCount: 1 },
        { ...row, id: 2, availabilityStatus: 'BUSY', availableCount: 0 },
        { ...row, id: 3, availabilityStatus: 'RENTED', availableCount: 0 },
        { ...row, id: 4, availabilityStatus: 'AVAILABLE', availableCount: 2 },
      ],
      total: 4,
      totalPages: 1,
    });
    const [held, unknown, rented, free] = list.items.map((t) => t.availability);
    expect(held).toMatchObject({ status: 'UNAVAILABLE', bookable: false });
    expect(unknown).toMatchObject({ status: 'UNAVAILABLE', bookable: false });
    expect(rented).toMatchObject({ status: 'RENTED', bookable: false });
    expect(free).toMatchObject({ status: 'AVAILABLE', bookable: true });
  });

  it('shows no badge for a status it has no wording for', () => {
    const list = mapToolList({
      items: [{ ...row, availabilityStatus: 'BUSY' }],
      total: 1,
      totalPages: 1,
    });
    expect(list.items[0].availability).toBeNull();
  });

  it('keeps amounts exactly as sent (R3)', () => {
    const list = mapToolList({
      items: [{ ...row, hourlyPrice: 12.75, dailyPrice: 237.5 }],
      total: 1,
      totalPages: 1,
    });
    expect(list.items[0]).toMatchObject({ hourlyPrice: 12.75, dailyPrice: 237.5 });
  });

  it('orders tool images primary first and has no per-tool protection fee (P3.4, OQ-46)', () => {
    const tool = mapToolDetails({
      ...row,
      description: null,
      safetyVideoUrl: 'uploads/tools/videos/v.mp4',
      images: [
        { id: 1, imageUrl: 'uploads/a.png', isPrimary: false },
        { id: 2, imageUrl: 'uploads/b.png', isPrimary: true },
      ],
    });
    expect(tool.images.map((i) => i.url)).toEqual([
      mediaUrl('uploads/b.png'),
      mediaUrl('uploads/a.png'),
    ]);
    expect(tool.imageUrl).toBe(mediaUrl('uploads/b.png'));
    expect(tool).toMatchObject({ depositAmount: 1000, protectionFee: null, consultPhone: null });
    expect(tool.safetyVideoUrl).toBe(mediaUrl('uploads/tools/videos/v.mp4'));
  });

  it('lists the packages that contain the tool, each once (live packageTools)', () => {
    const tool = mapToolDetails({
      ...row,
      images: [],
      packageTools: [
        { quantity: 2, package: { id: 3, name: 'باقة الحفر' } },
        { quantity: 2, package: { id: 3, name: 'باقة الحفر' } },
        { quantity: null, package: { id: 4, name: 'تركيب رفوف' } },
        { quantity: 1, package: null },
      ],
    });
    expect(tool.packages).toEqual([
      { id: 3, name: 'باقة الحفر', quantity: 2 },
      { id: 4, name: 'تركيب رفوف', quantity: 1 },
    ]);
    expect(mapToolDetails({ ...row, images: [] }).packages).toEqual([]);
  });

  it('rejects a response that breaks the contract', () => {
    expect(() => mapToolList({ items: [{ id: 1 }], total: 1, totalPages: 1 })).toThrow(
      expect.objectContaining({ code: ERROR_CODE.INVALID_RESPONSE }),
    );
  });

  it('maps categories', () => {
    expect(mapCategories([{ id: 1, name: 'سلالم', createdAt: '2026-12-02T00:00:00Z' }])).toEqual([
      { id: 1, name: 'سلالم', description: null },
    ]);
  });

  it('maps a package: tools from packageTools with their quantity (OQ-40)', () => {
    expect(mapPackage(pkg)).toEqual({
      id: 1,
      name: 'تركيب رفوف',
      description: null,
      imageUrl: mediaUrl('uploads/packages/p.png'),
      hourlyPrice: 22,
      dailyPrice: 350,
      tools: [{ id: 1, name: 'مثقب', quantity: 2, imageUrl: null }],
    });
    expect(() => mapPackage({ ...pkg, packageTools: [] })).toThrow();
  });

  it('gives each package tool its primary image (home toolboxes, P3.2)', () => {
    const withImages = {
      ...pkg,
      packageTools: [
        {
          quantity: 1,
          tool: {
            id: 1,
            name: 'مثقب',
            images: [{ id: 3, imageUrl: 'uploads/tools/images/d.png' }],
          },
        },
      ],
    };
    expect(mapPackage(withImages).tools[0].imageUrl).toBe(mediaUrl('uploads/tools/images/d.png'));
  });

  it('cuts the requested page from the unpaged package list', () => {
    const all = [1, 2, 3, 4, 5].map((id) => ({ ...pkg, id }));
    const second = mapPackageList(all, { page: 2, pageSize: 2 });
    expect(second.items.map((p) => p.id)).toEqual([3, 4]);
    expect(second).toMatchObject({ page: 2, pageSize: 2, total: 5, pageCount: 3 });
    expect(mapPackageList(all).items).toHaveLength(5);
    expect(mapPackageList([]).pageCount).toBe(1);
  });
});
