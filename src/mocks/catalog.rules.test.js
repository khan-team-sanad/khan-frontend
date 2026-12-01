import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeSearch, orderedImages } from './rules/catalog';
import { createSeed } from './fixtures/seed';

describe('mock catalog rules', () => {
  it('normalises Arabic letter variants and diacritics', () => {
    expect(normalizeSearch('  آلةُ  تلميعٍ ')).toBe('اله تلميع');
    expect(normalizeSearch('مكنسة')).toBe(normalizeSearch('مكنسه'));
    expect(normalizeSearch('إضاءة')).toBe(normalizeSearch('اضاءه'));
    expect(normalizeSearch('ـمثقـب')).toBe('مثقب');
  });

  it('matches name or description; an empty query matches everything', () => {
    const tool = { name: 'سلم مزدوج', description: 'قابل للطي' };
    expect(matchesQuery(tool, 'مزدوج')).toBe(true);
    expect(matchesQuery(tool, 'للطي')).toBe(true);
    expect(matchesQuery(tool, 'مثقب')).toBe(false);
    expect(matchesQuery(tool, '  ')).toBe(true);
  });

  it('orders images primary first', () => {
    const images = orderedImages([
      { id: 1, isPrimary: false },
      { id: 2, isPrimary: true },
      { id: 3, isPrimary: false },
    ]);
    expect(images.map((i) => i.id)).toEqual([2, 1, 3]);
  });

  it('seed: every tool has exactly one primary image; packages hold company tools only (C12)', () => {
    const seed = createSeed(Date.UTC(2026, 10, 30));
    for (const tool of seed.tools) {
      const primaries = seed.toolImages.filter((i) => i.toolId === tool.id && i.isPrimary);
      expect(primaries).toHaveLength(1);
    }
    const ownerToolIds = new Set(
      seed.toolUnits.filter((u) => u.ownerId !== null).map((u) => u.toolId),
    );
    for (const pt of seed.packageTools) expect(ownerToolIds.has(pt.toolId)).toBe(false);
  });
});
