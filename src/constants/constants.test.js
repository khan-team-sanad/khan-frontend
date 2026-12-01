import { describe, expect, it } from 'vitest';
import { BOOKING_ACTION, BOOKING_STATUS, allowedAdminActions } from './bookingStatus';
import { CUSTOMER_FEATURE_ROLES, ROLES } from './roles';
import { TOOL_UNIT_STATUS, ADMIN_SETTABLE_UNIT_STATUSES } from './toolUnitStatus';
import { STATUS_DOMAIN, TONE, statusStyle } from './statusStyles';
import { DAMAGE_LEVEL } from './damageLevel';
import { TECHNICIAN_REQUEST_STATUS } from './technicianRequestStatus';
import { EARNING_STATUS } from './earningStatus';
import { PAYMENT_TYPE } from './paymentType';

describe('roles (C10, C68)', () => {
  it('has the four user roles and no driver', () => {
    expect(ROLES.values).toEqual(['CUSTOMER', 'OWNER', 'TECHNICIAN', 'ADMIN']);
    expect(ROLES.has('DRIVER')).toBe(false);
  });

  it('lets owners and technicians use customer features', () => {
    expect(CUSTOMER_FEATURE_ROLES).toEqual(['CUSTOMER', 'OWNER', 'TECHNICIAN']);
    expect(CUSTOMER_FEATURE_ROLES).not.toContain('ADMIN');
  });
});

describe('booking state machine (§1.2)', () => {
  it('has no PENDING/REJECTED (C20)', () => {
    expect(BOOKING_STATUS.values).toEqual([
      'CONFIRMED',
      'ACTIVE',
      'RETURNED',
      'CANCELLED',
      'NO_SHOW',
    ]);
  });

  it('allows handover, cancel and no-show only before handover', () => {
    expect(allowedAdminActions('CONFIRMED')).toEqual(
      expect.arrayContaining([
        BOOKING_ACTION.HANDOVER,
        BOOKING_ACTION.CANCEL,
        BOOKING_ACTION.NO_SHOW,
      ]),
    );
    expect(allowedAdminActions('ACTIVE')).toEqual([
      BOOKING_ACTION.SET_DRIVER,
      BOOKING_ACTION.RETURN,
    ]);
    for (const terminal of ['RETURNED', 'CANCELLED', 'NO_SHOW']) {
      expect(allowedAdminActions(terminal)).toEqual([]);
    }
    expect(allowedAdminActions('UNKNOWN')).toEqual([]);
  });

  it('has no extend/approve/reject action (C20, C37)', () => {
    expect(Object.keys(BOOKING_ACTION)).not.toEqual(expect.arrayContaining(['EXTEND']));
    expect(Object.keys(BOOKING_ACTION).some((k) => /EXTEND|APPROVE|REJECT/.test(k))).toBe(false);
  });
});

describe('tool units (C26)', () => {
  it('has no THEFT state and RENTED is not admin-settable', () => {
    expect(TOOL_UNIT_STATUS.has('THEFT')).toBe(false);
    expect(ADMIN_SETTABLE_UNIT_STATUSES).not.toContain('RENTED');
  });
});

describe('statusStyles (§4.3, OQ-14)', () => {
  it.each([
    [STATUS_DOMAIN.UNIT, 'AVAILABLE', TONE.AVAILABLE],
    [STATUS_DOMAIN.BOOKING, 'RETURNED', TONE.AVAILABLE],
    [STATUS_DOMAIN.DAMAGE, 'NONE', TONE.AVAILABLE],
    [STATUS_DOMAIN.EARNING, 'PAID', TONE.AVAILABLE],
    [STATUS_DOMAIN.BOOKING, 'CONFIRMED', TONE.RESERVED],
    [STATUS_DOMAIN.TECH_REQUEST, 'OPEN', TONE.RESERVED],
    [STATUS_DOMAIN.UNIT, 'RENTED', TONE.RENTED],
    [STATUS_DOMAIN.BOOKING, 'ACTIVE', TONE.RENTED],
    [STATUS_DOMAIN.TECH_REQUEST, 'ACCEPTED', TONE.RENTED],
    [STATUS_DOMAIN.UNIT, 'MAINTENANCE', TONE.DANGER],
    [STATUS_DOMAIN.UNIT, 'LOST', TONE.DANGER],
    [STATUS_DOMAIN.BOOKING, 'CANCELLED', TONE.DANGER],
    [STATUS_DOMAIN.BOOKING, 'NO_SHOW', TONE.DANGER],
    [STATUS_DOMAIN.DAMAGE, 'MAJOR', TONE.DANGER],
    [STATUS_DOMAIN.TECH_REQUEST, 'UNFULFILLED', TONE.DANGER],
    [STATUS_DOMAIN.DAMAGE, 'MINOR', TONE.NEUTRAL],
    [STATUS_DOMAIN.TECH_REQUEST, 'COMPLETED', TONE.NEUTRAL],
    [STATUS_DOMAIN.TECH_REQUEST, 'CANCELLED', TONE.NEUTRAL],
    [STATUS_DOMAIN.EARNING, 'PENDING', TONE.NEUTRAL],
  ])('%s %s → %s', (domain, value, tone) => {
    expect(statusStyle(domain, value).tone).toBe(tone);
  });

  it('gives every known code an Arabic label', () => {
    const enums = [
      BOOKING_STATUS,
      TOOL_UNIT_STATUS,
      DAMAGE_LEVEL,
      TECHNICIAN_REQUEST_STATUS,
      EARNING_STATUS,
      PAYMENT_TYPE,
    ];
    for (const e of enums) {
      for (const code of e.values) expect(e.label(code)).toMatch(/[؀-ۿ]/);
    }
  });

  it('falls back to neutral and the raw code for unknown values', () => {
    expect(statusStyle(STATUS_DOMAIN.BOOKING, 'NEW_STATE')).toMatchObject({
      label: 'NEW_STATE',
      tone: TONE.NEUTRAL,
    });
    expect(statusStyle('nope', 'X').tone).toBe(TONE.NEUTRAL);
  });
});
