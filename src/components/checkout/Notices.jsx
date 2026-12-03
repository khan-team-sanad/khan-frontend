import { AlertOctagon, Layers } from 'lucide-react';

/**
 * The server changed the cart while confirming (409, FRONTEND_BREAKING_CHANGES 1.5): a tool
 * was hidden or its copies were taken, or a package could not stay whole. The cart already
 * holds the server's new version; the customer reviews it and confirms again.
 *
 * @param {{ conflict: { removedTools: { toolId: any, name: string, unavailableCount: number | null }[], splitPackages: { packageId: any, name: string }[] } | null }} props
 */
export function CartChangedNotice({ conflict }) {
  if (!conflict) return null;
  const { removedTools, splitPackages } = conflict;
  return (
    <section
      role="alert"
      aria-labelledby="cart-changed-title"
      className="space-y-3 rounded-card border border-status-danger/25 bg-status-dangerBg/60 p-5"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-status-danger" />
        <div className="space-y-1">
          <h3 id="cart-changed-title" className="font-bold text-ink">
            تغيّرت سلتك قبل التأكيد
          </h3>
          <p className="text-caption font-normal text-ink">
            حدّثنا السلة بما هو متاح الآن. راجعها ثم أكّد الحجز من جديد.
          </p>
        </div>
      </div>
      {removedTools.length ? (
        <ul className="space-y-1 ps-9 text-caption text-ink">
          {removedTools.map((t) => (
            <li key={t.toolId}>
              «{t.name}» لم تعد متاحة
              {t.unavailableCount ? ` (${t.unavailableCount} من القطع)` : ''}، فأُزيلت.
            </li>
          ))}
        </ul>
      ) : null}
      {splitPackages.length ? (
        <p className="flex items-start gap-2 ps-9 text-caption text-ink">
          <Layers aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          {splitPackages.map((p) => `باقة ${p.name}`).join('، ')}: لم تعد كاملة، فبقيت أدواتها
          المتاحة بأسعارها العادية.
        </p>
      ) : null}
    </section>
  );
}
