import { BOOKING_STATUS } from './bookingStatus';
import { TOOL_UNIT_STATUS } from './toolUnitStatus';
import { DAMAGE_LEVEL } from './damageLevel';
import { TECHNICIAN_REQUEST_STATUS } from './technicianRequestStatus';
import { EARNING_STATUS } from './earningStatus';
import { PAYMENT_TYPE } from './paymentType';
import { TOOL_AVAILABILITY } from './toolAvailability';

/**
 * Single source of status colours (CLAUDE.md §4.3). Every badge also carries a word,
 * so meaning never depends on colour alone. States without a colour in the brand
 * guide use the neutral tone (OQ-14).
 */
export const TONE = Object.freeze({
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  RENTED: 'rented',
  DANGER: 'danger',
  NEUTRAL: 'neutral',
});

/** Tailwind classes per tone. Token names only, no hex (R9). */
export const TONE_CLASSES = Object.freeze({
  available: 'bg-status-availableBg text-status-available border-status-available/30',
  reserved: 'bg-orange text-ink border-orange-700/30',
  rented: 'bg-status-rentedBg text-status-rented border-status-rented/30',
  danger: 'bg-status-dangerBg text-status-danger border-status-danger/30',
  neutral: 'bg-stone text-ink border-stone-line',
});

export const STATUS_DOMAIN = Object.freeze({
  BOOKING: 'booking',
  UNIT: 'unit',
  DAMAGE: 'damage',
  TECH_REQUEST: 'techRequest',
  EARNING: 'earning',
  PAYMENT: 'payment',
  AVAILABILITY: 'availability',
});

const DOMAINS = {
  booking: {
    enum: BOOKING_STATUS,
    tones: {
      CONFIRMED: TONE.RESERVED,
      ACTIVE: TONE.RENTED,
      RETURNED: TONE.AVAILABLE,
      CANCELLED: TONE.DANGER,
      NO_SHOW: TONE.DANGER,
    },
  },
  unit: {
    enum: TOOL_UNIT_STATUS,
    tones: {
      AVAILABLE: TONE.AVAILABLE,
      RENTED: TONE.RENTED,
      MAINTENANCE: TONE.DANGER,
      LOST: TONE.DANGER,
    },
  },
  damage: {
    enum: DAMAGE_LEVEL,
    tones: { NONE: TONE.AVAILABLE, MINOR: TONE.NEUTRAL, MAJOR: TONE.DANGER },
  },
  techRequest: {
    enum: TECHNICIAN_REQUEST_STATUS,
    tones: {
      OPEN: TONE.RESERVED,
      ACCEPTED: TONE.RENTED,
      COMPLETED: TONE.NEUTRAL,
      CANCELLED: TONE.NEUTRAL,
      UNFULFILLED: TONE.DANGER,
    },
  },
  earning: {
    enum: EARNING_STATUS,
    tones: { PENDING: TONE.NEUTRAL, PAID: TONE.AVAILABLE },
  },
  payment: {
    enum: PAYMENT_TYPE,
    tones: {},
  },
  // OQ-37: same tones as the unit states they summarise (§4.3).
  availability: {
    enum: TOOL_AVAILABILITY,
    tones: { AVAILABLE: TONE.AVAILABLE, RENTED: TONE.RENTED, UNAVAILABLE: TONE.DANGER },
  },
};

/**
 * @param {string} domain one of STATUS_DOMAIN
 * @param {string} value status code
 * @returns {{ label: string, tone: string, className: string }}
 */
export function statusStyle(domain, value) {
  const config = DOMAINS[domain];
  const tone = config?.tones[value] ?? TONE.NEUTRAL;
  const label = config ? config.enum.label(value) : String(value ?? '');
  return { label, tone, className: TONE_CLASSES[tone] };
}
