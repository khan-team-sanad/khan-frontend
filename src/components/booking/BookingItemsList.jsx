import { Layers } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { formatDate } from '@/utils/formatDate';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';

function Result({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-caption font-normal">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-ink">{children}</dd>
    </div>
  );
}

/**
 * The tools of a booking (P5.2), Figma «تفاصيل الحجز»: a grey box per tool with its name,
 * when it was handed over, and its deposit at the side. After the return, each line shows
 * its own result: return time, damage level, late fee and deposit refunded, as computed by
 * the server (C23, C30).
 *
 * @param {{ items: object[], packages: { id: any, name: string }[] }} props
 */
export function BookingItemsList({ items, packages }) {
  const packageName = (id) => packages.find((p) => String(p.id) === String(id))?.name;
  return (
    <ul className="space-y-2">
      {items.map((item) => {
        const returned = Boolean(item.actualReturnTime);
        return (
          <li key={item.id} className="rounded-control bg-stone px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">{item.toolName}</p>
                {item.fromPackageId ? (
                  <p className="flex items-center gap-1 text-caption font-normal text-ink-muted">
                    <Layers aria-hidden="true" className="h-3.5 w-3.5" />
                    ضمن باقة {packageName(item.fromPackageId)}
                  </p>
                ) : null}
                <p className="text-caption font-normal text-ink-muted">
                  {item.handoverAt ? `سُلّمت: ${formatDate(item.handoverAt)}` : 'لم تُسلَّم بعد'}
                </p>
              </div>
              <div className="shrink-0 text-end">
                <p className="text-[11px] text-ink-muted">الوديعة</p>
                <PriceDisplay
                  amount={item.depositAmountAtBooking}
                  size="sm"
                  className="font-bold text-ink"
                />
              </div>
            </div>
            {returned ? (
              <dl className="mt-3 space-y-1 border-t border-stone-line/80 pt-3">
                <Result label="أُعيدت">{formatDate(item.actualReturnTime)}</Result>
                {item.damageLevel ? (
                  <Result label="حالة الأداة">
                    <StatusBadge domain={STATUS_DOMAIN.DAMAGE} value={item.damageLevel} />
                  </Result>
                ) : null}
                <Result label="غرامة التأخير">
                  <PriceDisplay amount={item.lateFee} size="sm" />
                </Result>
                <Result label="الوديعة المستردة">
                  <PriceDisplay
                    amount={item.depositRefund}
                    size="sm"
                    className={item.depositRefund ? 'text-status-available' : 'text-status-danger'}
                  />
                </Result>
              </dl>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
