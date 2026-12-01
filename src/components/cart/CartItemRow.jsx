import { Link } from 'react-router-dom';
import { AlertTriangle, Layers, Trash2, Wrench } from 'lucide-react';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { paths } from '@/routes/routePaths';
import { usePackage, useTool } from '@/hooks/queries/useCatalog';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';

function RowShell({ image, children, onRemove, removeLabel }) {
  return (
    <div className="flex gap-4 rounded-card border border-stone-line/70 bg-white p-3 shadow-soft sm:p-4">
      {image}
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full text-ink-muted transition hover:bg-status-dangerBg hover:text-status-danger"
      >
        <Trash2 aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}

/**
 * One cart line (P4.3): a tool or a package, with its reference prices from the catalog
 * (display only; the booking price comes from the quote, R3) and a remove button.
 *
 * @param {{ item: { kind: 'TOOL' | 'PACKAGE', id: any }, onRemove: () => void }} props
 */
export function CartItemRow({ item, onRemove }) {
  const isTool = item.kind === CART_ITEM_KIND.TOOL;
  const tool = useTool(isTool ? item.id : null);
  const pkg = usePackage(isTool ? null : item.id);
  const query = isTool ? tool : pkg;

  if (query.isPending) {
    return (
      <div className="flex gap-4 rounded-card border border-stone-line/70 bg-white p-4">
        <Skeleton className="h-20 w-24 rounded-control" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
    );
  }

  if (query.isError) {
    return (
      <RowShell
        image={
          <span className="flex h-20 w-24 shrink-0 items-center justify-center rounded-control bg-status-dangerBg text-status-danger">
            <AlertTriangle aria-hidden="true" className="h-7 w-7" />
          </span>
        }
        onRemove={onRemove}
        removeLabel="حذف العنصر من السلة"
      >
        <p className="font-bold">لم يعد هذا العنصر معروضاً</p>
        <p className="text-caption font-normal text-ink-muted">احذفه من السلة لتتابع الحجز.</p>
      </RowShell>
    );
  }

  const data = query.data;
  const to = isTool ? paths.tool(data.id) : paths.package(data.id);
  return (
    <RowShell
      image={
        <Link to={to} className="shrink-0" tabIndex={-1} aria-hidden="true">
          <SmartImage
            src={data.imageUrl}
            alt=""
            className="h-20 w-24 rounded-control sm:h-24 sm:w-28"
          />
        </Link>
      }
      onRemove={onRemove}
      removeLabel={`حذف ${data.name} من السلة`}
    >
      <p className="inline-flex items-center gap-1.5 text-caption text-teal-700">
        {isTool ? (
          <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
        ) : (
          <Layers aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        {CART_ITEM_KIND.label(item.kind)}
      </p>
      <Link
        to={to}
        className="font-bold text-ink no-underline hover:text-teal-700 hover:no-underline"
      >
        {data.name}
      </Link>
      {!isTool ? (
        <p className="truncate text-caption font-normal text-ink-muted">
          {data.tools.map((t) => t.name).join('، ')}
        </p>
      ) : null}
      <p className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <PriceDisplay amount={data.dailyPrice} unit="/ اليوم" size="sm" className="text-ink" />
        <PriceDisplay amount={data.hourlyPrice} unit="/ الساعة" size="sm" />
      </p>
    </RowShell>
  );
}
