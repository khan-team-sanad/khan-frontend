import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { XCircle } from 'lucide-react';
import { qk } from '@/api/queryKeys';
import { useCancelBooking } from '@/hooks/mutations/useBookingMutations';
import { toast } from '@/store/uiStore';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/Button';
import { Countdown } from '@/components/ui/Countdown';

/**
 * Customer self-cancel (P5.3, C39). Shown only while the server says `canCancel`, with a
 * countdown to `cancellableUntil` on the server clock (R12). At zero the booking is
 * refetched and the button disappears without a reload. The server stays the judge:
 * CANCEL_WINDOW_EXPIRED is shown in the dialog.
 *
 * @param {{ booking: { id: any, code: string, canCancel: boolean, cancellableUntil: string | null } }} props
 */
export function CustomerCancelAction({ booking }) {
  const [open, setOpen] = useState(false);
  const cancel = useCancelBooking(booking.id);
  const queryClient = useQueryClient();

  if (!booking.canCancel || !booking.cancellableUntil) return null;

  const onConfirm = () =>
    cancel.mutate(undefined, {
      onSuccess: () => {
        setOpen(false);
        toast.success('أُلغي الحجز', `الحجز ${booking.code}`);
      },
    });

  return (
    <section
      aria-label="إلغاء الحجز"
      className="flex flex-col gap-4 rounded-card border border-orange-700/20 bg-white p-5 shadow-soft sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="space-y-1">
        <p className="font-bold">غيّرت رأيك؟</p>
        <Countdown
          until={booking.cancellableUntil}
          label="يمكنك إلغاء الحجز بنفسك خلال"
          expiredText="انتهت مهلة الإلغاء الذاتي."
          onExpire={() =>
            queryClient.invalidateQueries({ queryKey: qk.booking(String(booking.id)) })
          }
          className="text-caption"
        />
      </div>
      <Button
        variant="quiet"
        onClick={() => {
          cancel.reset();
          setOpen(true);
        }}
        startIcon={<XCircle aria-hidden="true" className="h-4 w-4" />}
        className="text-status-danger hover:border-status-danger/40 hover:bg-status-dangerBg"
      >
        إلغاء الحجز
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        onConfirm={onConfirm}
        title="إلغاء الحجز؟"
        description={`سيُلغى الحجز ${booking.code} وتتحرر أدواته. لا يمكن التراجع عن الإلغاء.`}
        confirmLabel="نعم، ألغِ الحجز"
        cancelLabel="أبقِ الحجز"
        tone="danger"
        loading={cancel.isPending}
        error={cancel.error}
      />
    </section>
  );
}
