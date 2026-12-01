import { useEffect, useState } from 'react';
import { CheckCircle2, PackageCheck, X } from 'lucide-react';
import { DAMAGE_LEVEL } from '@/constants/damageLevel';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { useReturnBooking, useReturnPreview } from '@/hooks/mutations/useAdminMutations';
import { useServerClock } from '@/hooks/ui/useServerClock';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { cn } from '@/utils/cn';
import { FormAlert } from '@/components/common/FormAlert';
import { PhotoCapture } from '@/components/common/PhotoCapture';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Button } from '@/components/ui/Button';
import { DateTimePicker } from '@/components/ui/DateTimePicker';
import { AffectedBookingsList } from './AffectedBookingsList';
import { SettlementPreview } from './SettlementPreview';

const DAMAGE_STYLE = {
  NONE: 'border-status-available bg-status-availableBg text-status-available',
  MINOR: 'border-ink bg-stone text-ink',
  MAJOR: 'border-status-danger bg-status-dangerBg text-status-danger',
};

function DamagePicker({ name, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-caption">مستوى الضرر</legend>
      <div className="flex flex-wrap gap-2">
        {DAMAGE_LEVEL.values.map((level) => (
          <label
            key={level}
            className={cn(
              'cursor-pointer rounded-full border-2 px-4 py-1.5 font-semibold transition has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-teal-700',
              value === level
                ? DAMAGE_STYLE[level]
                : 'border-stone-line bg-white text-ink-muted hover:border-teal-300',
            )}
          >
            <input
              type="radio"
              name={name}
              value={level}
              checked={value === level}
              onChange={() => onChange(level)}
              className="sr-only"
            />
            {DAMAGE_LEVEL.label(level)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ReturnItemForm({
  index,
  item,
  value,
  onChange,
  previewLine,
  collection,
  nowIso,
  photoError,
  timeError,
}) {
  return (
    <li className="rounded-card border border-stone-line/70 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          <span className="ltr-nums me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-caption text-white">
            {index + 1}
          </span>
          {item.toolName}
          {item.unitCode ? (
            <span className="ltr-nums ms-2 text-caption font-normal text-ink-muted">
              {item.unitCode}
            </span>
          ) : null}
        </p>
        {previewLine ? (
          <span className="flex flex-wrap items-center gap-3 text-caption font-normal">
            <span>
              غرامة:{' '}
              <PriceDisplay amount={previewLine.lateFee} size="sm" className="font-bold text-ink" />
            </span>
            <span>
              استرداد:{' '}
              <PriceDisplay
                amount={previewLine.depositRefund}
                size="sm"
                className="font-bold text-status-available"
              />
            </span>
          </span>
        ) : null}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          {collection ? (
            <DateTimePicker
              label="وقت الاستلام الفعلي"
              value={value.actualReturnTime}
              onChange={(actualReturnTime) => onChange({ actualReturnTime })}
              max={nowIso}
              hint="الوقت الذي استلم فيه السائق الأداة. يمكن أن يكون أبكر من الآن."
              error={timeError}
              required
            />
          ) : (
            <div>
              <p className="text-caption">وقت الإرجاع الفعلي</p>
              <p className="font-semibold">الآن · {formatDate(value.actualReturnTime, 'time')}</p>
            </div>
          )}
          {previewLine && previewLine.lateMinutes > 0 ? (
            <p className="text-caption text-orange-700">
              تأخر {formatDuration(previewLine.lateMinutes, 'MINUTE')} عن موعد النهاية.
            </p>
          ) : null}
          <DamagePicker
            name={`damage-${item.id}`}
            value={value.damageLevel}
            onChange={(damageLevel) => onChange({ damageLevel })}
          />
          <label className="block space-y-1.5">
            <span className="block text-caption">ملاحظات (اختياري)</span>
            <textarea
              rows={2}
              value={value.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              className="w-full rounded-control border border-stone-line bg-white px-3 py-2 outline-none focus:border-teal-700"
            />
          </label>
        </div>
        <PhotoCapture
          label={`صورة إرجاع ${item.toolName}`}
          value={value.media}
          onChange={(media) => onChange({ media })}
          error={photoError}
        />
      </div>
    </li>
  );
}

/**
 * Return and settlement (P6.6, C13, C23, C30, C31, C35, C36, C53, C56). One operation for
 * all lines (OQ-11), each with its own time and damage. The late fee and refund per line
 * come from return/preview as the server computes them; there is no field to type a refund
 * (§2.4, P6 acceptance 2).
 *
 * @param {{ booking: object, onClose: () => void }} props
 */
export function ReturnPanel({ booking, onClose }) {
  const { now } = useServerClock();
  // «Now» on the server clock, captured once when the panel opens.
  const [nowIso] = useState(() => new Date(now()).toISOString());
  const collection = booking.returnMethod === RETURN_METHOD.COLLECTION;
  const preview = useReturnPreview(booking.id);
  const submit = useReturnBooking(booking.id);
  const [lines, setLines] = useState(() =>
    Object.fromEntries(
      booking.items.map((i) => [
        i.id,
        { actualReturnTime: nowIso, damageLevel: null, notes: '', media: null },
      ]),
    ),
  );
  const [settled, setSettled] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [affected, setAffected] = useState(null);

  const ready = booking.items.every((i) => lines[i.id].damageLevel && lines[i.id].actualReturnTime);
  const previewBody = ready
    ? JSON.stringify({
        items: booking.items.map((i) => ({
          bookingItemId: i.id,
          actualReturnTime: lines[i.id].actualReturnTime,
          damageLevel: lines[i.id].damageLevel,
        })),
      })
    : null;
  const debouncedBody = useDebounce(previewBody, 250);
  const runPreview = preview.mutate;
  useEffect(() => {
    if (debouncedBody) runPreview(JSON.parse(debouncedBody));
  }, [debouncedBody, runPreview]);

  const update = (id, patch) => setLines((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  const data = ready ? preview.data : null;
  const lineOf = (id) => data?.items.find((l) => String(l.bookingItemId) === String(id));
  const fields = { ...(preview.error?.fields ?? {}), ...(submit.error?.fields ?? {}) };
  const missingPhotos = booking.items.filter((i) => !lines[i.id].media).length;

  const confirm = () => {
    if (!ready || missingPhotos || !settled || !data) {
      setShowErrors(true);
      return;
    }
    submit.mutate(
      {
        items: booking.items.map((i) => ({
          bookingItemId: i.id,
          actualReturnTime: lines[i.id].actualReturnTime,
          damageLevel: lines[i.id].damageLevel,
          imageId: lines[i.id].media.id,
          ...(lines[i.id].notes.trim() ? { notes: lines[i.id].notes.trim() } : {}),
        })),
        confirmSettlement: true,
      },
      {
        onSuccess: (result) => {
          toast.success('تم الإرجاع', `الحجز ${booking.code} صار مُعاداً.`);
          if (result.affectedBookings.length) setAffected(result.affectedBookings);
          else onClose();
        },
      },
    );
  };

  if (affected) {
    return (
      <section className="space-y-4 rounded-card border-2 border-status-danger/40 bg-white p-5 shadow-lift">
        <h2 className="text-heading">حجوزات تأثرت بهذا الإرجاع</h2>
        <p className="text-ink-muted">
          حُوّلت قطعة إلى الصيانة بسبب ضرر كبير، وهذه حجوزاتها القادمة. عالجها يدوياً، فلا إلغاء
          تلقائياً.
        </p>
        <AffectedBookingsList bookings={affected} />
        <Button variant="secondary" onClick={onClose}>
          تم
        </Button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="return-title"
      className="rounded-card border-2 border-teal-700 bg-stone/40 p-5 shadow-lift"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id="return-title" className="flex items-center gap-2 text-heading">
          <PackageCheck aria-hidden="true" className="h-6 w-6 text-teal-700" />
          الإرجاع والتسوية
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق الإرجاع"
          className="rounded-full p-2 hover:bg-white"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <ol className="space-y-3">
          {booking.items.map((item, idx) => (
            <ReturnItemForm
              key={item.id}
              index={idx}
              item={item}
              value={lines[item.id]}
              onChange={(patch) => update(item.id, patch)}
              previewLine={lineOf(item.id)}
              collection={collection}
              nowIso={nowIso}
              photoError={
                (showErrors && !lines[item.id].media ? 'صورة الإرجاع مطلوبة لكل أداة.' : null) ??
                fields[`items.${idx}.imageId`]
              }
              timeError={fields[`items.${idx}.actualReturnTime`]}
            />
          ))}
        </ol>

        <div className="space-y-4 xl:sticky xl:top-24">
          {data ? (
            <SettlementPreview
              title="التسوية كما حسبها الخادم"
              payments={data.payments}
              totals={[
                { label: 'غرامة تُقبض', amount: data.lateFeeToCollect },
                { label: 'وديعة تُعاد', amount: data.depositToRefund, tone: 'out' },
              ]}
              loading={preview.isPending}
            />
          ) : (
            <div className="rounded-card border border-dashed border-stone-line bg-white p-5 text-caption font-normal text-ink-muted">
              {preview.isError && !Object.keys(fields).length
                ? preview.error.message
                : 'اختر مستوى الضرر لكل أداة لتظهر الغرامة والاسترداد.'}
            </div>
          )}

          <label className="grid grid-cols-[auto_1fr] items-start gap-x-3 rounded-card border border-stone-line bg-white p-4">
            <input
              type="checkbox"
              checked={settled}
              onChange={(e) => setSettled(e.target.checked)}
              className="row-span-2 mt-1 h-5 w-5 accent-teal-700"
            />
            <span className="block font-bold">قبضت الغرامة وأعدت الوديعة</span>
            <span className="block text-caption font-normal text-ink-muted">
              بالتأكيد تُسجَّل الحركتان، ويصبح الحجز مُعاداً.
            </span>
          </label>
          {showErrors && !ready ? (
            <p role="alert" className="text-caption text-status-danger">
              اختر مستوى الضرر لكل أداة.
            </p>
          ) : null}
          {showErrors && ready && !settled ? (
            <p role="alert" className="text-caption text-status-danger">
              أكّد التسوية.
            </p>
          ) : null}
          {submit.error && !Object.keys(submit.error.fields ?? {}).length ? (
            <FormAlert>{submit.error.message}</FormAlert>
          ) : null}

          <Button
            size="lg"
            fullWidth
            onClick={confirm}
            loading={submit.isPending}
            loadingText="جارٍ التسجيل…"
            startIcon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
          >
            تأكيد الإرجاع
          </Button>
        </div>
      </div>
    </section>
  );
}
