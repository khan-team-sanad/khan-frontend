import { AlertOctagon, CalendarClock, Layers, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/**
 * Unavailable lines (P4.6, C9, C34). Confirm stays disabled while any remain.
 * A line from a split package is removed by removing its package.
 *
 * @param {{
 *   items: { name: string, kind: string, refId: any, fromPackageId?: any, splitFromPackage?: boolean }[],
 *   packageName: (id: any) => string | undefined,
 *   onRemove: (ref: { kind: 'TOOL' | 'PACKAGE', id: any }) => void,
 *   onChangeSchedule: () => void,
 * }} props
 */
export function ItemAvailabilityNotice({ items, packageName, onRemove, onChangeSchedule }) {
  if (!items.length) return null;
  return (
    <section
      role="alert"
      aria-labelledby="unavailable-title"
      className="space-y-4 rounded-card border border-status-danger/25 bg-status-dangerBg/60 p-5"
    >
      <div className="flex items-start gap-3">
        <AlertOctagon aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-status-danger" />
        <div>
          <h3 id="unavailable-title" className="font-bold text-ink">
            {items.length === 1 ? 'عنصر غير متاح في موعدك' : 'عناصر غير متاحة في موعدك'}
          </h3>
          <p className="text-caption font-normal text-ink">
            احذفه من السلة أو غيّر الموعد، ثم أكّد الحجز.
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {items.map((item, i) => {
          const pkg = item.fromPackageId ? packageName(item.fromPackageId) : null;
          const ref = pkg
            ? { kind: 'PACKAGE', id: item.fromPackageId }
            : { kind: 'TOOL', id: item.refId };
          return (
            <li
              key={`${item.refId}-${i}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-white p-3"
            >
              <span>
                <span className="block font-bold">{item.name}</span>
                {pkg ? (
                  <span className="block text-caption font-normal text-ink-muted">
                    من باقة {pkg}
                  </span>
                ) : null}
              </span>
              <Button
                variant="quiet"
                size="sm"
                onClick={() => onRemove(ref)}
                startIcon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
              >
                {pkg ? 'حذف الباقة من السلة' : 'حذف من السلة'}
              </Button>
            </li>
          );
        })}
      </ul>
      <Button
        variant="secondary"
        size="sm"
        onClick={onChangeSchedule}
        startIcon={<CalendarClock aria-hidden="true" className="h-4 w-4" />}
      >
        تغيير الموعد
      </Button>
    </section>
  );
}

/**
 * A package split because one of its tools is unavailable (P4.7, C14).
 * @param {{ packages: { id: any, name: string }[] }} props
 */
export function PackageSplitNotice({ packages }) {
  if (!packages.length) return null;
  return (
    <section className="flex items-start gap-3 rounded-card border border-teal-700/20 bg-teal-50 p-5">
      <Layers aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-teal-700" />
      <div className="space-y-1">
        <h3 className="font-bold">
          {packages.map((p) => `باقة ${p.name}`).join('، ')}: حُسبت أدوات مفردة
        </h3>
        <p className="text-caption font-normal text-ink">
          إحدى أدوات الباقة غير متاحة في موعدك، فحُسبت أدواتها المتاحة منفردة بأسعارها العادية بدل
          سعر الباقة.
        </p>
      </div>
    </section>
  );
}
