import { Layers, Wrench } from 'lucide-react';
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
 * The tools of a booking (P5.2). After the return, each line shows its own result: return
 * time, damage level, late fee and deposit refunded, as computed by the server (C23, C30).
 *
 * @param {{ items: object[], packages: { id: any, name: string }[] }} props
 */
export function BookingItemsList({ items, packages }) {
  const packageName = (id) => packages.find((p) => String(p.id) === String(id))?.name;
  return (
    <ul className="divide-y divide-stone-line/70">
      {items.map((item) => {
        const returned = Boolean(item.actualReturnTime);
        return (
          <li key={item.id} className="flex gap-3 py-4 first:pt-0 last:pb-0">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone text-teal-700"
            >
              {item.fromPackageId ? <Layers className="h-5 w-5" /> : <Wrench className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold">
                  {item.toolName}
                  {item.fromPackageId ? (
                    <span className="ms-2 text-caption font-normal text-ink-muted">
                      ضمن باقة {packageName(item.fromPackageId)}
                    </span>
                  ) : null}
                </p>
                {item.damageLevel ? (
                  <StatusBadge domain={STATUS_DOMAIN.DAMAGE} value={item.damageLevel} />
                ) : null}
              </div>
              <dl className="space-y-1">
                <Result label="الوديعة">
                  <PriceDisplay amount={item.depositAmountAtBooking} size="sm" />
                </Result>
                {item.handoverAt ? (
                  <Result label="سُلّمت">{formatDate(item.handoverAt)}</Result>
                ) : null}
                {returned ? (
                  <>
                    <Result label="أُعيدت">{formatDate(item.actualReturnTime)}</Result>
                    <Result label="غرامة التأخير">
                      <PriceDisplay amount={item.lateFee} size="sm" />
                    </Result>
                    <Result label="الوديعة المستردة">
                      <PriceDisplay
                        amount={item.depositRefund}
                        size="sm"
                        className={
                          item.depositRefund ? 'text-status-available' : 'text-status-danger'
                        }
                      />
                    </Result>
                  </>
                ) : null}
              </dl>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
