const SYRIA_CODE = '963';

/** Converts Arabic-Indic and Persian digits to western digits. */
export function toWesternDigits(text) {
  return String(text ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/**
 * Normalises a Syrian phone to international digits without "+":
 * 0912345678 → 963912345678. Returns null when there are no digits.
 */
export function toInternationalDigits(phone) {
  const cleaned = toWesternDigits(phone).replace(/[^\d+]/g, '');
  if (!cleaned) return null;
  if (cleaned.startsWith('+')) return cleaned.slice(1).replace(/\D/g, '') || null;
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  if (cleaned.startsWith(SYRIA_CODE)) return cleaned;
  if (cleaned.startsWith('0')) return SYRIA_CODE + cleaned.slice(1);
  return cleaned;
}

/** tel: link for calling (C7). */
export function telLink(phone) {
  const intl = toInternationalDigits(phone);
  return intl ? `tel:+${intl}` : null;
}

/** WhatsApp link (C7). */
export function whatsappLink(phone, text) {
  const intl = toInternationalDigits(phone);
  if (!intl) return null;
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${intl}${query}`;
}
