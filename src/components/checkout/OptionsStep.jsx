import { Check, ShieldCheck, Wrench } from 'lucide-react';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';

function OptionCard({ icon: Icon, title, checked, onChange, children, fee }) {
  return (
    <label
      className={cn(
        'relative flex cursor-pointer gap-4 rounded-card border-2 bg-white p-5 transition',
        'has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-teal-700',
        checked ? 'border-teal-700 shadow-soft' : 'border-stone-line hover:border-teal-300',
      )}
    >
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
        aria-label={title}
      />
      <span
        aria-hidden="true"
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition',
          checked ? 'bg-teal-700 text-white' : 'bg-stone text-teal-700',
        )}
      >
        <Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1 space-y-2">
        <span className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-bold">{title}</span>
          {fee}
        </span>
        <span className="block text-caption font-normal text-ink-muted">{children}</span>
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
    </label>
  );
}

/**
 * Step 3 (P4.4 ③): protection for the whole booking (OQ-09) and «أضف فنّي» (C16).
 * Wording follows C23 and C63: protection covers minor damage only and is not refundable.
 * Fees are shown from the quote once selected (R3).
 *
 * @param {{ draft: import('@/store/cartStore').BookingDraft, setDraft: (patch: object) => void, quote?: { totals: { protection: number }, technicianFee?: number | null } | null }} props
 */
export function OptionsStep({ draft, setDraft, quote }) {
  const protectionFee =
    draft.protectionSelected && quote ? (
      <PriceDisplay amount={quote.totals.protection} size="sm" className="text-teal-700" />
    ) : (
      <span className="text-caption font-normal text-ink-muted">نسبة من الإيجار</span>
    );
  const techFee =
    draft.technicianRequested && typeof quote?.technicianFee === 'number' ? (
      <PriceDisplay amount={quote.technicianFee} size="sm" className="text-teal-700" />
    ) : (
      <span className="text-caption font-normal text-ink-muted">أجر حسب الأدوات</span>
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
      >
        نرسل طلبك إلى فنيّي الشركة مع الحجز، وأول فنّي يقبله يتواصل معك ويأتي في موعدك. تتابع حالة
        الطلب من «حجوزاتي».
      </OptionCard>
    </div>
  );
}
