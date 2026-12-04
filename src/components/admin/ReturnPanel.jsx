import { useState } from 'react';
import { CheckCircle2, PackageCheck, PackageX, SearchX, X } from 'lucide-react';
import { DAMAGE_LEVEL } from '@/constants/damageLevel';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { useMarkLost, useReturnItem } from '@/hooks/mutations/useAdminMutations';
import { useServerClock } from '@/hooks/ui/useServerClock';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { cn } from '@/utils/cn';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { PhotoCapture } from '@/components/common/PhotoCapture';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { DateTimePicker } from '@/components/ui/DateTimePicker';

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

/** A closed line: what the server recorded (late fee and refund are its figures). */
function ClosedLine({ index, item }) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-card border border-stone-line/70 bg-white/70 p-4">
      <span className="ltr-nums inline-flex h-6 w-6 items-center justify-center rounded-full bg-status-available text-caption text-white">
        {index + 1}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">
          {item.toolName}
          {item.unitCode ? (
            <span className="ltr-nums ms-2 text-caption font-normal text-ink-muted">
              {item.unitCode}
            </span>
          ) : null}
        </span>
        <span className="block text-caption font-normal text-ink-muted">
          {item.lost
            ? 'سُجّلت مفقودة: احتُجزت وديعتها.'
            : `أُرجعت ${formatDate(item.actualReturnTime)}`}
        </span>
      </span>
      {item.damageLevel ? (
        <StatusBadge domain={STATUS_DOMAIN.DAMAGE} value={item.damageLevel} />
      ) : null}
      <span className="flex flex-wrap gap-3 text-caption font-normal">
        <span>
          غرامة:{' '}
          <PriceDisplay amount={item.lateFee ?? 0} size="sm" className="font-bold text-ink" />
        </span>
        <span>
          مسترد:{' '}
          <PriceDisplay
            amount={item.depositRefund ?? 0}
            size="sm"
            className="font-bold text-status-available"
          />
        </span>
      </span>
    </li>
  );
}

function LostDialog({ booking, item, onClose }) {
  const markLost = useMarkLost(booking.id);
  const [notes, setNotes] = useState('');
  const [photo, setPhoto] = useState(null);
  return (
    <ConfirmDialog
      open
      onClose={onClose}
      onConfirm={() =>
        markLost.mutate(
          { itemId: item.id, notes: notes.trim() || undefined, photo: photo?.file },
          {
            onSuccess: () => {
              toast.success('سُجّلت الأداة مفقودة', item.toolName);
              onClose();
            },
          },
        )
      }
      title={`${item.toolName}: مفقودة أو مسروقة؟`}
      description="تُحتجز وديعة هذه النسخة كاملة، وتصبح القطعة «مفقودة»، ولا غرامة تأخير عليها."
      confirmLabel="تسجيلها مفقودة"
      tone="danger"
      loading={markLost.isPending}
      error={markLost.error}
    >
      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="block text-caption">ملاحظات</span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="ما الذي حدث؟"
            className="w-full rounded-control border border-stone-line bg-white px-3 py-2 outline-none focus:border-teal-700"
          />
        </label>
        <PhotoCapture label="صورة إثبات" value={photo} onChange={setPhoto} required={false} />
      </div>
    </ConfirmDialog>
  );
}

function ReturnItemForm({ booking, index, item, collection, nowIso, onLost }) {
  const submit = useReturnItem(booking.id);
  const [value, setValue] = useState({
    damageLevel: null,
    notes: '',
    photo: null,
    actualReturnTime: nowIso,
  });
  const [showErrors, setShowErrors] = useState(false);
  const set = (patch) => setValue((v) => ({ ...v, ...patch }));
  const fields = submit.error?.fields ?? {};

  const confirm = () => {
    if (!value.damageLevel || !value.photo) {
      setShowErrors(true);
      return;
    }
    submit.mutate(
      {
        itemId: item.id,
        damageLevel: value.damageLevel,
        notes: value.notes.trim() || undefined,
        // Only the driver's pickup time is sent (C56); otherwise the server uses «now».
        actualReturnTime: collection ? value.actualReturnTime : undefined,
        photo: value.photo.file,
      },
      { onSuccess: () => toast.success('سُجّل الإرجاع', item.toolName) },
    );
  };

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
        <span className="text-caption font-normal text-ink-muted">
          وديعة محصّلة:{' '}
          <PriceDisplay amount={item.depositAmountAtBooking} size="sm" className="text-ink" />
        </span>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-4">
          {collection ? (
            <DateTimePicker
              label="وقت الاستلام الفعلي"
              value={value.actualReturnTime}
              onChange={(actualReturnTime) => set({ actualReturnTime })}
              max={nowIso}
              hint="الوقت الذي استلم فيه السائق الأداة. يمكن أن يكون أبكر من الآن."
              error={fields.actualReturnTime}
              required
            />
          ) : (
            <div>
              <p className="text-caption">وقت الإرجاع الفعلي</p>
              <p className="font-semibold">الآن · {formatDate(nowIso, 'time')}</p>
            </div>
          )}
          <DamagePicker
            name={`damage-${item.id}`}
            value={value.damageLevel}
            onChange={(damageLevel) => set({ damageLevel })}
          />
          {showErrors && !value.damageLevel ? (
            <p role="alert" className="text-caption text-status-danger">
              اختر مستوى الضرر.
            </p>
          ) : null}
          <label className="block space-y-1.5">
            <span className="block text-caption">ملاحظات (اختياري)</span>
            <textarea
              rows={2}
              value={value.notes}
              onChange={(e) => set({ notes: e.target.value })}
              className="w-full rounded-control border border-stone-line bg-white px-3 py-2 outline-none focus:border-teal-700"
            />
          </label>
        </div>
        <PhotoCapture
          label={`صورة إرجاع ${item.toolName}`}
          value={value.photo}
          onChange={(photo) => set({ photo })}
          error={showErrors && !value.photo ? 'صورة الإرجاع مطلوبة.' : fields.image}
        />
      </div>
      {submit.error && !Object.keys(fields).length ? (
        <div className="mt-3">
          <FormAlert>{submit.error.message}</FormAlert>
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-line/70 pt-4">
        <button
          type="button"
          onClick={onLost}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-caption text-status-danger hover:bg-status-dangerBg"
        >
          <SearchX aria-hidden="true" className="h-4 w-4" />
          مفقودة أو مسروقة
        </button>
        <Button
          variant="secondary"
          onClick={confirm}
          loading={submit.isPending}
          loadingText="جارٍ التسجيل…"
          startIcon={<CheckCircle2 aria-hidden="true" className="h-4 w-4" />}
        >
          تسجيل إرجاع هذه الأداة
        </Button>
      </div>
    </li>
  );
}

/**
 * Return (C13, C23, C30, C31, C35, C36, C53, C56, C72, C83): one copy at a time, as the
 * backend records it. The late fee and the refund are the server's, shown on the line once
 * recorded; there is no field to type an amount (§2.4). The booking becomes RETURNED when
 * its last copy is closed; the unit goes back to AVAILABLE (the admin changes it by hand
 * afterwards if needed, C98).
 *
 * @param {{ booking: object, onClose: () => void }} props
 */
export function ReturnPanel({ booking, onClose }) {
  const { now } = useServerClock();
  const [nowIso] = useState(() => new Date(now()).toISOString());
  const [lostItem, setLostItem] = useState(null);
  const collection = booking.returnMethod === RETURN_METHOD.COLLECTION;
  const open = booking.items.filter((i) => !i.closed && !i.lost);

  return (
    <section
      aria-labelledby="return-title"
      className="rounded-card border-2 border-teal-700 bg-stone/40 p-5 shadow-lift"
    >
      <header className="mb-4 flex items-center justify-between gap-3">
        <h2 id="return-title" className="flex items-center gap-2 text-heading">
          <PackageCheck aria-hidden="true" className="h-6 w-6 text-teal-700" />
          تسجيل الإرجاع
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
      <p className="mb-4 text-caption font-normal text-ink-muted">
        سجّل كل أداة على حدة عند وصولها. يحسب الخادم غرامة التأخير والوديعة المستردة، وتظهر على السطر
        بعد التسجيل.
      </p>

      <ol className="space-y-3">
        {booking.items.map((item, idx) =>
          item.closed || item.lost ? (
            <ClosedLine key={item.id} index={idx} item={item} />
          ) : (
            <ReturnItemForm
              key={item.id}
              booking={booking}
              index={idx}
              item={item}
              collection={collection}
              nowIso={nowIso}
              onLost={() => setLostItem(item)}
            />
          ),
        )}
      </ol>

      {!open.length ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card bg-status-availableBg/70 p-4">
          <p className="flex items-center gap-2 font-bold text-status-available">
            <PackageX aria-hidden="true" className="h-5 w-5" />
            أُغلقت كل أدوات الحجز.
          </p>
          <Button variant="secondary" onClick={onClose}>
            تم
          </Button>
        </div>
      ) : null}

      {lostItem ? (
        <LostDialog booking={booking} item={lostItem} onClose={() => setLostItem(null)} />
      ) : null}
    </section>
  );
}
