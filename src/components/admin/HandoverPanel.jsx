import { useEffect, useState } from 'react';
import { CheckCircle2, PackageOpen, X } from 'lucide-react';
import { useHandover, useHandoverPreview } from '@/hooks/mutations/useAdminMutations';
import { toast } from '@/store/uiStore';
import { FormAlert } from '@/components/common/FormAlert';
import { PhotoCapture } from '@/components/common/PhotoCapture';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { SettlementPreview } from './SettlementPreview';

function HandoverItemForm({ index, line, value, onChange, error }) {
  return (
    <li className="rounded-card border border-stone-line/70 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          <span className="ltr-nums me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-caption text-white">
            {index + 1}
          </span>
          {line.toolName}
        </p>
        {line.unitOptions?.length ? (
          <label className="flex items-center gap-2 text-caption">
            القطعة
            <select
              value={value.unitId ?? line.unitId ?? ''}
              onChange={(e) => onChange({ unitId: e.target.value ? Number(e.target.value) : null })}
              className="min-h-9 rounded-control border border-stone-line bg-white px-2"
            >
              {!line.unitId ? <option value="">اختر</option> : null}
              {line.unitOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.code}
                </option>
              ))}
            </select>
          </label>
        ) : line.unitCode ? (
          <span className="ltr-nums rounded-full bg-stone px-3 py-1 text-caption">
            {line.unitCode}
          </span>
        ) : null}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <PhotoCapture
          label={`صورة تسليم ${line.toolName}`}
          value={value.media}
          onChange={(media) => onChange({ media })}
          error={error}
        />
        <label className="space-y-1.5">
          <span className="block text-caption">ملاحظات (اختياري)</span>
          <textarea
            rows={3}
            value={value.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            placeholder="خدوش أو نقص في الملحقات…"
            className="w-full rounded-control border border-stone-line bg-white px-3 py-2 outline-none focus:border-teal-700"
          />
        </label>
      </div>
    </li>
  );
}

/**
 * Handover (P6.5, C3, C5, C21, C62, C69): a photo per tool line, notes, the unit if the
 * server offers a choice (OQ-01), the settlement preview from the server, then «استلمت
 * المبلغ». The admin enters no amount (OQ-26).
 *
 * @param {{ booking: object, onClose: () => void }} props
 */
export function HandoverPanel({ booking, onClose }) {
  const preview = useHandoverPreview(booking.id);
  const handover = useHandover(booking.id);
  const [lines, setLines] = useState(() =>
    Object.fromEntries(booking.items.map((i) => [i.id, { media: null, notes: '', unitId: null }])),
  );
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const units = booking.items.map((i) => ({
    bookingItemId: i.id,
    unitId: lines[i.id].unitId ?? undefined,
  }));
  const unitsKey = JSON.stringify(units);
  const runPreview = preview.mutate;
  useEffect(() => {
    runPreview({ items: JSON.parse(unitsKey) });
  }, [runPreview, unitsKey]);

  const update = (id, patch) => setLines((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  const missingPhotos = booking.items.filter((i) => !lines[i.id].media).length;
  const fieldErrors = handover.error?.fields ?? {};

  const confirm = () => {
    if (missingPhotos || !cashConfirmed) {
      setShowErrors(true);
      return;
    }
    handover.mutate(
      {
        items: booking.items.map((i) => ({
          bookingItemId: i.id,
          ...(lines[i.id].unitId ? { unitId: lines[i.id].unitId } : {}),
          imageId: lines[i.id].media.id,
          ...(lines[i.id].notes.trim() ? { notes: lines[i.id].notes.trim() } : {}),
        })),
        confirmCashReceived: true,
      },
      {
        onSuccess: () => {
          toast.success('تم التسليم', `الحجز ${booking.code} صار جارياً.`);
          onClose();
        },
      },
    );
  };

  const data = preview.data;

  return (
    <section
      aria-labelledby="handover-title"
      className="rounded-card border-2 border-teal-700 bg-stone/40 p-5 shadow-lift"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id="handover-title" className="flex items-center gap-2 text-heading">
          <PackageOpen aria-hidden="true" className="h-6 w-6 text-teal-700" />
          تسليم الحجز
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق التسليم"
          className="rounded-full p-2 hover:bg-white"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </header>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <ol className="space-y-3">
          {(
            data?.items ??
            booking.items.map((i) => ({
              bookingItemId: i.id,
              toolName: i.toolName,
              unitCode: i.unitCode,
            }))
          ).map((line, idx) => (
            <HandoverItemForm
              key={line.bookingItemId}
              index={idx}
              line={line}
              value={lines[line.bookingItemId]}
              onChange={(patch) => update(line.bookingItemId, patch)}
              error={
                (showErrors && !lines[line.bookingItemId].media
                  ? 'صورة التسليم مطلوبة لكل أداة.'
                  : null) ?? fieldErrors[`items.${idx}.imageId`]
              }
            />
          ))}
        </ol>

        <div className="space-y-4 xl:sticky xl:top-24">
          {data ? (
            <SettlementPreview
              title="المطلوب عند التسليم"
              payments={data.payments}
              totals={[{ label: 'يُقبض نقداً', amount: data.payableAtHandover }]}
              loading={preview.isPending}
            />
          ) : preview.isError ? (
            <FormAlert>{preview.error.message}</FormAlert>
          ) : (
            <Skeleton className="h-60 rounded-card" />
          )}

          <label className="grid grid-cols-[auto_1fr] items-start gap-x-3 rounded-card border border-stone-line bg-white p-4">
            <input
              type="checkbox"
              checked={cashConfirmed}
              onChange={(e) => setCashConfirmed(e.target.checked)}
              className="row-span-2 mt-1 h-5 w-5 accent-teal-700"
            />
            <span className="block font-bold">استلمت المبلغ نقداً</span>
            <span className="block text-caption font-normal text-ink-muted">
              بالتأكيد تُسجَّل الحركات أعلاه باسمك، ويصبح الحجز جارياً.
            </span>
          </label>
          {showErrors && !cashConfirmed ? (
            <p role="alert" className="text-caption text-status-danger">
              أكّد استلام المبلغ.
            </p>
          ) : null}
          {showErrors && missingPhotos ? (
            <p role="alert" className="text-caption text-status-danger">
              ينقص {missingPhotos === 1 ? 'صورة أداة واحدة' : `صور ${missingPhotos} أدوات`}.
            </p>
          ) : null}
          {handover.error && !Object.keys(fieldErrors).length ? (
            <FormAlert>{handover.error.message}</FormAlert>
          ) : null}

          <Button
            size="lg"
            fullWidth
            onClick={confirm}
            loading={handover.isPending}
            loadingText="جارٍ التسليم…"
            startIcon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
          >
            تأكيد التسليم
          </Button>
        </div>
      </div>
    </section>
  );
}
