import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Clock3, PackageOpen, Wallet, X } from 'lucide-react';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { useHandover } from '@/hooks/mutations/useAdminMutations';
import { useUnits } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { FormAlert } from '@/components/common/FormAlert';
import { PhotoCapture } from '@/components/common/PhotoCapture';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Button } from '@/components/ui/Button';

/** Another free copy of the same tool (C101), loaded only when the admin asks to swap. */
function UnitSwap({ line, value, takenIds, onChange }) {
  const [open, setOpen] = useState(false);
  const units = useUnits(open ? line.toolId : null);
  const free = (units.data ?? []).filter(
    (u) =>
      u.status === TOOL_UNIT_STATUS.AVAILABLE &&
      String(u.id) !== String(line.unitId) &&
      !takenIds.includes(String(u.id)),
  );

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-caption text-teal-700 hover:bg-teal-50"
      >
        <ArrowLeftRight aria-hidden="true" className="h-3.5 w-3.5" />
        تبديل القطعة
      </button>
    );
  }
  return (
    <label className="flex items-center gap-2 text-caption">
      القطعة المسلَّمة
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value || null)}
        disabled={units.isPending}
        className="min-h-9 rounded-control border border-stone-line bg-white px-2"
      >
        <option value="">{line.unitCode ?? 'كما في الحجز'}</option>
        {free.map((u) => (
          <option key={u.id} value={u.id}>
            {u.code}
          </option>
        ))}
      </select>
      {units.isSuccess && !free.length ? (
        <span className="text-ink-muted">لا نسخة أخرى متاحة.</span>
      ) : null}
    </label>
  );
}

function HandoverItemForm({ index, line, value, takenIds, onChange, error }) {
  return (
    <li className="rounded-card border border-stone-line/70 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">
          <span className="ltr-nums me-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-caption text-white">
            {index + 1}
          </span>
          {line.toolName}
          {line.unitCode ? (
            <span className="ltr-nums ms-2 rounded-full bg-stone px-2.5 py-0.5 text-caption font-semibold">
              {line.unitCode}
            </span>
          ) : null}
        </p>
        <UnitSwap
          line={line}
          value={value.toolUnitId}
          takenIds={takenIds}
          onChange={(toolUnitId) => onChange({ toolUnitId })}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <PhotoCapture
          label={`صورة تسليم ${line.toolName}`}
          value={value.photo}
          onChange={(photo) => onChange({ photo })}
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
 * Handover (C3, C5, C62, C69, C99, C101): a photo per copy, notes, an optional swap to
 * another free copy of the same tool, then «استلمت المبلغ». The amount due is the
 * server's (`amountDueAtHandover`); the rental clock starts now (C93). The backend refuses
 * a handover outside store hours with its own message (C81).
 *
 * @param {{ booking: object, onClose: () => void }} props
 */
export function HandoverPanel({ booking, onClose }) {
  const handover = useHandover(booking.id);
  const [lines, setLines] = useState(() =>
    Object.fromEntries(
      booking.items.map((i) => [i.id, { photo: null, notes: '', toolUnitId: null }]),
    ),
  );
  const [cashConfirmed, setCashConfirmed] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const update = (id, patch) => setLines((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
  const missingPhotos = booking.items.filter((i) => !lines[i.id].photo).length;
  const takenBy = (id) =>
    booking.items
      .filter((i) => i.id !== id)
      .map((i) => String(lines[i.id].toolUnitId ?? i.unitId ?? ''))
      .filter(Boolean);

  const confirm = () => {
    if (missingPhotos || !cashConfirmed) {
      setShowErrors(true);
      return;
    }
    handover.mutate(
      {
        items: booking.items.map((i) => ({
          bookingItemId: i.id,
          toolUnitId: lines[i.id].toolUnitId ?? undefined,
          notes: lines[i.id].notes,
          photo: lines[i.id].photo.file,
        })),
      },
      {
        onSuccess: () => {
          toast.success('تم التسليم', `الحجز ${booking.code} صار جارياً.`);
          onClose();
        },
      },
    );
  };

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
          {booking.items.map((line, idx) => (
            <HandoverItemForm
              key={line.id}
              index={idx}
              line={line}
              value={lines[line.id]}
              takenIds={takenBy(line.id)}
              onChange={(patch) => update(line.id, patch)}
              error={showErrors && !lines[line.id].photo ? 'صورة التسليم مطلوبة لكل أداة.' : null}
            />
          ))}
        </ol>

        <div className="space-y-4 xl:sticky xl:top-24">
          <section
            aria-label="المطلوب عند التسليم"
            className="rounded-card bg-ink p-5 text-white shadow-lift"
          >
            <p className="flex items-center gap-2 text-caption text-teal-300">
              <Wallet aria-hidden="true" className="h-4 w-4" />
              يُقبض نقداً الآن
            </p>
            {typeof booking.amountDueAtHandover === 'number' ? (
              <PriceDisplay
                amount={booking.amountDueAtHandover}
                size="lg"
                className="mt-1 text-white [&_span]:text-white/70"
              />
            ) : (
              <p className="mt-1 text-heading">—</p>
            )}
            <p className="mt-3 text-caption font-normal text-white/70">
              الإيجار والوديعة والرسوم كما يحسبها الخادم. تُسجَّل الحركات النقدية باسمك عند التأكيد.
            </p>
          </section>
          <p className="flex gap-2 rounded-control bg-white px-3 py-2 text-caption font-normal text-ink-muted">
            <Clock3 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
            يبدأ وقت الإيجار لحظة التأكيد، والتسليم ضمن ساعات عمل المقر فقط.
          </p>

          <label className="grid grid-cols-[auto_1fr] items-start gap-x-3 rounded-card border border-stone-line bg-white p-4">
            <input
              type="checkbox"
              checked={cashConfirmed}
              onChange={(e) => setCashConfirmed(e.target.checked)}
              className="row-span-2 mt-1 h-5 w-5 accent-teal-700"
            />
            <span className="block font-bold">استلمت المبلغ نقداً</span>
            <span className="block text-caption font-normal text-ink-muted">
              بالتأكيد يصبح الحجز جارياً، وتُسجَّل القطع مؤجَّرة.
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
          {handover.error ? <FormAlert>{handover.error.message}</FormAlert> : null}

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
