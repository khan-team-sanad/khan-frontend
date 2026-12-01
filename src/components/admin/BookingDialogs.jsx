import { useState } from 'react';
import { ADMIN_CANCEL_REASONS, CANCEL_REASON } from '@/constants/cancelReason';
import { useAdminCancel, useNoShow, useSetDriver } from '@/hooks/mutations/useAdminMutations';
import { toast } from '@/store/uiStore';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const REASON_HELP = {
  TOOL_UNAVAILABLE: 'من جهة الشركة: لا يُحسب على الزبون.',
  DELIVERY_NOT_POSSIBLE: 'العنوان بعيد جداً أو يتعذّر الوصول إليه (C45). لا يُحسب على الزبون.',
  CUSTOMER_REQUEST: 'طلب الزبون الإلغاء بعد انتهاء مهلته الذاتية.',
};

/** Driver name and phone as plain text (C58), for DELIVERY or COLLECTION only. */
export function DriverDialog({ booking, open, onClose }) {
  const setDriver = useSetDriver(booking.id);
  const [name, setName] = useState(booking.delivery?.driverName ?? '');
  const [phone, setPhone] = useState(booking.delivery?.driverPhone ?? '');
  const fields = setDriver.error?.fields ?? {};

  const save = (e) => {
    e.preventDefault();
    setDriver.mutate(
      { driverName: name.trim(), driverPhone: phone.trim() },
      {
        onSuccess: () => {
          toast.success('حُفظ السائق');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="بيانات السائق"
      description="الاسم والرقم نص عادي، فالسائق ليس مستخدماً في النظام. يراهما الزبون في حجزه."
      size="sm"
    >
      <form onSubmit={save} className="space-y-4" noValidate>
        <Input
          label="اسم السائق"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fields.driverName}
          required
        />
        <Input
          label="رقم السائق"
          type="tel"
          dir="ltr"
          inputMode="tel"
          placeholder="09XXXXXXXX"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={fields.driverPhone}
          required
        />
        {setDriver.error && !Object.keys(fields).length ? (
          <FormAlert>{setDriver.error.message}</FormAlert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            تراجع
          </Button>
          <Button type="submit" variant="secondary" loading={setDriver.isPending}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Admin cancel before handover, with a reason from the list (P6.7, C41, C45). */
export function CancelBookingDialog({ booking, open, onClose }) {
  const cancel = useAdminCancel(booking.id);
  const [reason, setReason] = useState(null);
  const [missing, setMissing] = useState(false);

  const confirm = () => {
    if (!reason) {
      setMissing(true);
      return;
    }
    cancel.mutate(reason, {
      onSuccess: () => {
        toast.success('أُلغي الحجز', booking.code);
        onClose();
      },
    });
  };

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={confirm}
      title={`إلغاء الحجز ${booking.code}`}
      description="تتحرر الأدوات، ويُلغى طلب الفني المرتبط إن وُجد (C42). لا يمكن التراجع."
      confirmLabel="إلغاء الحجز"
      cancelLabel="تراجع"
      tone="danger"
      loading={cancel.isPending}
      error={cancel.error}
    >
      <fieldset className="space-y-2">
        <legend className="mb-2 font-bold">سبب الإلغاء</legend>
        {ADMIN_CANCEL_REASONS.map((r) => (
          <label
            key={r}
            className="grid cursor-pointer grid-cols-[auto_1fr] gap-x-3 rounded-control border border-stone-line p-3 has-[:checked]:border-teal-700 has-[:checked]:bg-teal-50/60"
          >
            <input
              type="radio"
              name="cancel-reason"
              value={r}
              checked={reason === r}
              onChange={() => {
                setReason(r);
                setMissing(false);
              }}
              className="row-span-2 mt-1 accent-teal-700"
            />
            <span className="block font-semibold">{CANCEL_REASON.label(r)}</span>
            <span className="block text-caption font-normal text-ink-muted">{REASON_HELP[r]}</span>
          </label>
        ))}
        {missing ? (
          <p role="alert" className="text-caption text-status-danger">
            اختر سبب الإلغاء.
          </p>
        ) : null}
      </fieldset>
    </ConfirmDialog>
  );
}

/** «لم يحضر» for a CONFIRMED booking (P6.8, C40, C41). */
export function NoShowDialog({ booking, open, onClose }) {
  const noShow = useNoShow(booking.id);
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={() =>
        noShow.mutate(undefined, {
          onSuccess: () => {
            toast.success('سُجّل عدم الحضور', booking.code);
            onClose();
          },
        })
      }
      title="تسجيل عدم الحضور؟"
      description={`تتحرر أدوات الحجز ${booking.code} فوراً، ويُحسب عدم الحضور في سجل الزبون. لا حظر تلقائي.`}
      confirmLabel="تسجيل عدم الحضور"
      tone="danger"
      loading={noShow.isPending}
      error={noShow.error}
    />
  );
}
