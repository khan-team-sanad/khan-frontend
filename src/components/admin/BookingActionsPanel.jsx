import { Ban, PackageCheck, PackageOpen, UserRoundX, UserRoundPen } from 'lucide-react';
import { BOOKING_ACTION, allowedAdminActions } from '@/constants/bookingStatus';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { Button } from '@/components/ui/Button';

/**
 * The actions allowed from the booking's current state, and only those (P6.3, §1.2).
 * Single source: `allowedAdminActions` in constants/bookingStatus.js. No extend (C37), no
 * approve/reject (C20), no manual technician assignment (C1). The server still refuses any
 * other transition with INVALID_STATE (R10).
 *
 * @param {{ booking: { status: string, deliveryMethod: string, returnMethod: string }, onAction: (action: string) => void, disabled?: boolean }} props
 */
export function BookingActionsPanel({ booking, onAction, disabled = false }) {
  const allowed = allowedAdminActions(booking.status);
  const needsDriver =
    booking.deliveryMethod === DELIVERY_METHOD.DELIVERY ||
    booking.returnMethod === RETURN_METHOD.COLLECTION;
  const can = (a) => allowed.includes(a);

  if (!allowed.length) {
    return (
      <p className="rounded-card border border-stone-line/70 bg-white p-4 text-caption font-normal text-ink-muted shadow-soft">
        لا إجراءات متاحة لهذا الحجز في حالته الحالية.
      </p>
    );
  }

  return (
    <section
      aria-label="إجراءات الحجز"
      className="space-y-2 rounded-card border border-stone-line/70 bg-white p-4 shadow-soft"
    >
      <h2 className="mb-1 text-caption text-ink-muted">الإجراءات</h2>
      {can(BOOKING_ACTION.HANDOVER) ? (
        <Button
          size="lg"
          fullWidth
          disabled={disabled}
          onClick={() => onAction(BOOKING_ACTION.HANDOVER)}
          startIcon={<PackageOpen aria-hidden="true" className="h-5 w-5" />}
        >
          بدء التسليم
        </Button>
      ) : null}
      {can(BOOKING_ACTION.RETURN) ? (
        <Button
          size="lg"
          fullWidth
          disabled={disabled}
          onClick={() => onAction(BOOKING_ACTION.RETURN)}
          startIcon={<PackageCheck aria-hidden="true" className="h-5 w-5" />}
        >
          تسجيل الإرجاع
        </Button>
      ) : null}
      {can(BOOKING_ACTION.SET_DRIVER) && needsDriver ? (
        <Button
          variant="quiet"
          fullWidth
          disabled={disabled}
          onClick={() => onAction(BOOKING_ACTION.SET_DRIVER)}
          startIcon={<UserRoundPen aria-hidden="true" className="h-4 w-4" />}
        >
          بيانات السائق
        </Button>
      ) : null}
      {can(BOOKING_ACTION.NO_SHOW) ? (
        <Button
          variant="quiet"
          fullWidth
          disabled={disabled}
          onClick={() => onAction(BOOKING_ACTION.NO_SHOW)}
          startIcon={<UserRoundX aria-hidden="true" className="h-4 w-4" />}
        >
          لم يحضر الزبون
        </Button>
      ) : null}
      {can(BOOKING_ACTION.CANCEL) ? (
        <Button
          variant="quiet"
          fullWidth
          disabled={disabled}
          onClick={() => onAction(BOOKING_ACTION.CANCEL)}
          startIcon={<Ban aria-hidden="true" className="h-4 w-4" />}
          className="text-status-danger hover:border-status-danger/40 hover:bg-status-dangerBg"
        >
          إلغاء الحجز
        </Button>
      ) : null}
    </section>
  );
}
