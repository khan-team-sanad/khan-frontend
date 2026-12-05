import { Check, ShieldCheck, Wrench } from 'lucide-react';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';

function OptionCard({ icon: Icon, title, checked, onChange, children, fee, disabled = false }) {
  return (
    <label
      className={cn(
        // Icon, title and switch on one row; on phones the explanation takes the full width
        // below them instead of a narrow column between the icon and the switch.
        'relative grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-3 rounded-card border-2 bg-white p-4 transition sm:gap-x-4 sm:p-5',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700',
        disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        checked ? 'border-teal-700 shadow-soft' : 'border-stone-line hover:border-teal-300',
      )}
    >
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
        aria-label={title}
      />
      <span
        aria-hidden="true"
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition sm:row-span-2 sm:h-12 sm:w-12',
          checked ? 'bg-teal-700 text-white' : 'bg-stone text-teal-700',
        )}
      >
        <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
      </span>
      <span className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 gap-y-1 self-center">
        <span className="font-bold">{title}</span>
        {fee}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          'relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition',
          checked ? 'bg-teal-700' : 'bg-stone-line',
        )}
      >
        <span
          className={cn(
            'absolute flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-soft transition-all',
            checked ? 'start-[22px]' : 'start-0.5',
          )}
        >
          {checked ? <Check className="h-3 w-3 text-teal-700" /> : null}
        </span>
      </span>
      <span className="col-span-3 block text-caption font-normal text-ink-muted sm:col-span-2 sm:col-start-2">
        {children}
      </span>
    </label>
  );
}

/**
 * Protection for the whole booking (OQ-09) and «أضف فنّي» (C16), from the server cart's
 * summary (khan-api Full): protection is a percentage of the rent, the technician's fee is
 * the server's, and the technician cannot be asked for when a tool does not support it
 * (technicianFee 0). Wording follows C23 and C63. Nothing is computed here (R3).
 *
 * @param {{ draft: import('@/store/cartStore').BookingDraft, setDraft: (patch: object) => void, summary?: import('@/api/mappers/cart').Cart['summary'] | null }} props
 */
export function OptionsStep({ draft, setDraft, summary }) {
  const protectionFee = (
    <span className="text-caption text-teal-700">
      {typeof summary?.protectionPercent === 'number'
        ? `${summary.protectionPercent}٪ من الإيجار`
        : 'نسبة من الإيجار'}
    </span>
  );
  const technicianAvailable = summary ? summary.technicianAvailable : true;
  const techFee =
    typeof summary?.technicianFee === 'number' && technicianAvailable ? (
      <PriceDisplay amount={summary.technicianFee} size="sm" className="text-teal-700" />
    ) : (
      <span className="text-caption font-normal text-ink-muted">
        {technicianAvailable ? 'أجر حسب الأدوات' : 'غير متاح لهذه الأدوات'}
      </span>
    );

  return (
    <div className="space-y-4">
      <OptionCard
        icon={ShieldCheck}
        title="الحماية"
        checked={draft.protectionSelected}
        onChange={(protectionSelected) => setDraft({ protectionSelected })}
        fee={protectionFee}
      >
        تغطي الضرر البسيط فقط: إن رجعت أداة بضرر بسيط استرددت وديعتها كاملة. لا تغطي الضرر الكبير،
        ورسمها لا يُسترد. ودون حماية، يحتجز الضرر البسيط وديعة الأداة.
      </OptionCard>
      <OptionCard
        icon={Wrench}
        title="أضف فنّياً"
        checked={draft.technicianRequested}
        onChange={(technicianRequested) => setDraft({ technicianRequested })}
        fee={techFee}
        disabled={!technicianAvailable && !draft.technicianRequested}
      >
        نرسل طلبك إلى فنيّي الشركة مع الحجز، وأول فنّي يقبله يتواصل معك ويأتي في موعدك. تتابع حالة
        الطلب من «حجوزاتي».
      </OptionCard>
    </div>
  );
}
