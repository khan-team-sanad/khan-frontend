import { CalendarClock, Clock, Minus, Plus, Sun } from 'lucide-react';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { dayjs } from '@/utils/dayjs';
import { DateTimePicker } from '@/components/ui/DateTimePicker';
import { ChoiceCards } from './ChoiceCards';

const UNIT = { HOUR: 'HOUR', DAY: 'DAY' };

/**
 * Step 1 (P4.4 ①): rental type, start (not in the past, Damascus time) and duration
 * (integer ≥ 1). The end time is the server's, from the quote. Limits come from
 * /config/public when present (OQ-18, OQ-27); the server stays the judge.
 *
 * @param {{
 *   draft: import('@/store/cartStore').BookingDraft,
 *   setDraft: (patch: object) => void,
 *   config?: { minLeadMinutes?: number|null, maxAdvanceDays?: number|null, maxDuration?: { HOUR: number, DAY: number }|null },
 *   quote?: { endTime: string } | null,
 *   fieldErrors?: { startTime?: string, duration?: string },
 * }} props
 */
export function ScheduleStep({ draft, setDraft, config, quote, fieldErrors = {} }) {
  const now = dayjs();
  const min = now.add(config?.minLeadMinutes ?? 0, 'minute').format();
  const max = config?.maxAdvanceDays ? now.add(config.maxAdvanceDays, 'day').format() : undefined;
  const maxDuration = config?.maxDuration?.[draft.rentalType] ?? null;
  const duration = draft.duration;

  const setDuration = (n) => {
    if (!Number.isInteger(n) || n < 1) return;
    if (maxDuration && n > maxDuration) return;
    setDraft({ duration: n });
  };

  return (
    <div className="space-y-8">
      <ChoiceCards
        legend="نوع الإيجار"
        value={draft.rentalType}
        onChange={(rentalType) => {
          const cap = config?.maxDuration?.[rentalType];
          setDraft({ rentalType, duration: cap && duration > cap ? cap : duration });
        }}
        options={[
          {
            value: UNIT.HOUR,
            title: RENTAL_TYPE.label(UNIT.HOUR),
            description: 'للأعمال القصيرة: تدفع عن كل ساعة.',
            icon: Clock,
          },
          {
            value: UNIT.DAY,
            title: RENTAL_TYPE.label(UNIT.DAY),
            description: 'اليوم 24 ساعة من موعد البداية.',
            icon: Sun,
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-start">
        <DateTimePicker
          label="موعد البداية"
          value={draft.startTime}
          onChange={(startTime) => setDraft({ startTime })}
          min={min}
          max={max}
          required
          hint={
            config?.minLeadMinutes
              ? `بعد ${formatDuration(config.minLeadMinutes, 'MINUTE')} من الآن على الأقل.`
              : undefined
          }
          error={fieldErrors.startTime}
        />

        <fieldset className="space-y-1.5">
          <legend className="text-caption text-ink">
            المدة
            <span className="ms-1 text-status-danger" aria-hidden="true">
              *
            </span>
          </legend>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDuration(duration - 1)}
              disabled={duration <= 1}
              aria-label="إنقاص المدة"
              className="flex h-11 w-11 items-center justify-center rounded-control border border-stone-line bg-white transition hover:border-teal-700 disabled:opacity-40"
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </button>
            <label className="sr-only" htmlFor="checkout-duration">
              المدة بعدد {draft.rentalType === UNIT.DAY ? 'الأيام' : 'الساعات'}
            </label>
            <input
              id="checkout-duration"
              type="number"
              inputMode="numeric"
              dir="ltr"
              min={1}
              max={maxDuration ?? undefined}
              value={duration}
              onChange={(e) => setDuration(Number.parseInt(e.target.value, 10))}
              aria-invalid={fieldErrors.duration ? true : undefined}
              className="h-11 w-20 rounded-control border border-stone-line bg-white text-center text-heading outline-none focus:border-teal-700"
            />
            <button
              type="button"
              onClick={() => setDuration(duration + 1)}
              disabled={Boolean(maxDuration) && duration >= maxDuration}
              aria-label="زيادة المدة"
              className="flex h-11 w-11 items-center justify-center rounded-control border border-stone-line bg-white transition hover:border-teal-700 disabled:opacity-40"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </button>
            <span className="ms-1 font-semibold">
              {draft.rentalType === UNIT.DAY ? 'يوم' : 'ساعة'}
            </span>
          </div>
          <p className="text-caption font-normal text-ink-muted" aria-live="polite">
            {formatDuration(duration, draft.rentalType)}
            {maxDuration ? ` · حتى ${formatDuration(maxDuration, draft.rentalType)}` : ''}
          </p>
          {fieldErrors.duration ? (
            <p className="text-caption text-status-danger">{fieldErrors.duration}</p>
          ) : null}
        </fieldset>
      </div>

      <div className="flex items-start gap-3 rounded-card bg-teal-50 p-4">
        <CalendarClock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
        <div className="text-caption font-normal">
          {quote && draft.startTime ? (
            <>
              <p className="font-bold text-ink">
                من {formatDate(quote.startTime, 'weekdayDateTime')}
              </p>
              <p className="font-bold text-ink">
                إلى {formatDate(quote.endTime, 'weekdayDateTime')}
              </p>
              <p className="mt-1 text-ink-muted">
                أعد الأدوات قبل موعد النهاية لتتجنب غرامة التأخير.
              </p>
            </>
          ) : (
            <p className="text-ink-muted">اختر موعد البداية لنحسب موعد النهاية والسعر.</p>
          )}
        </div>
      </div>
    </div>
  );
}
