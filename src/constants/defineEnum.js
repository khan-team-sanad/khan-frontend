/**
 * Builds a frozen enum: codes, Arabic labels, ordered values and helpers.
 * Arabic names follow CLAUDE.md §9 (adopted in OQ-13). Codes follow OQ-21.
 *
 * @template {string} K
 * @param {Record<K, string>} labels code -> Arabic label
 */
export function defineEnum(labels) {
  const values = Object.freeze(Object.keys(labels));
  const codes = Object.freeze(Object.fromEntries(values.map((v) => [v, v])));
  return Object.freeze({
    ...codes,
    values,
    labels: Object.freeze({ ...labels }),
    /** Arabic label, or the raw code for an unknown value (never throws). */
    label(code) {
      return labels[code] ?? String(code ?? '');
    },
    has(code) {
      return Object.prototype.hasOwnProperty.call(labels, code);
    },
  });
}
