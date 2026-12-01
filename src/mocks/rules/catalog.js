/**
 * Catalog rules of the mock server (G3, G4, C7, OQ-08). Mock-only.
 */

/**
 * Normalises Arabic text for search: strips diacritics and tatweel, unifies alef forms,
 * ta marbuta and alef maqsura, lowercases Latin letters.
 * @param {string | null | undefined} text
 */
export function normalizeSearch(text) {
  return String(text ?? '')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when the tool name or description contains the query (empty query matches all). */
export function matchesQuery(tool, query) {
  const q = normalizeSearch(query);
  if (!q) return true;
  return normalizeSearch(tool.name).includes(q) || normalizeSearch(tool.description).includes(q);
}

/** Images of a tool, primary first (P3.4: isPrimary). */
export function orderedImages(images) {
  return [...images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.id - b.id);
}
