import { CalendarDays, Clock } from 'lucide-react';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Input } from '@/components/ui/Input';
import { ChoiceCards } from './ChoiceCards';
import { OptionsStep } from './OptionsStep';

/**
 * Rental and options (khan-api Full, PM decision 2026-12-03): hourly or daily and the
 * duration, then protection and the technician. There is no start date: the rental clock
 * starts when the tools are handed over. Rates are the cart's, shown as sent (R3).
 *
 * @param {{
 *   draft: import('@/store/cartStore').BookingDraft,
 *   setDraft: (patch: object) => void,
 *   summary?: import('@/api/mappers/cart').Cart['summary'] | null,
 *   fieldErrors?: { duration?: string },
 * }} props
 */
export function RentalStep({ draft, setDraft, summary, fieldErrors = {} }) {
  const unit = draft.rentalType === RENTAL_TYPE.HOUR ? 'HOUR' : 'DAY';
  return (
    <div className="space-y-8">
      <ChoiceCards
        legend="كيف تستأجر؟"
        value={draft.rentalType}
        onChange={(rentalType) => setDraft({ rentalType })}
        options={[
          {
            value: RENTAL_TYPE.DAY,
            title: 'باليوم',
            description: 'لشغل يأخذ يوماً أو أكثر.',
            icon: CalendarDays,
            meta: summary ? (
              <PriceDisplay
                amount={summary.perDay}
                unit="/ اليوم"
                size="sm"
                className="text-teal-700"
              />
            ) : null,
          },
          {
            value: RENTAL_TYPE.HOUR,
            title: 'بالساعة',
            description: 'لشغل قصير، تدفع على قدر الساعات.',
            icon: Clock,
            meta: summary ? (
              <PriceDisplay
                amount={summary.perHour}
                unit="/ الساعة"
                size="sm"
                className="text-teal-700"
              />
            ) : null,
          },
        ]}
      />

      <div className="max-w-xs">
        <Input
          label={unit === 'HOUR' ? 'عدد الساعات' : 'عدد الأيام'}
          type="number"
          inputMode="numeric"
          dir="ltr"
          min={1}
          step={1}
          required
          value={Number.isFinite(draft.duration) ? draft.duration : ''}
          onChange={(e) =>
            setDraft({ duration: e.target.value === '' ? Number.NaN : Number(e.target.value) })
          }
          error={fieldErrors.duration}
          hint="يبدأ الوقت حين تستلم الأدوات، لا من الآن."
        />
      </div>

      <div className="space-y-3">
        <h3 className="font-bold">خيارات اختيارية</h3>
        <OptionsStep draft={draft} setDraft={setDraft} summary={summary} />
      </div>
    </div>
  );
}
