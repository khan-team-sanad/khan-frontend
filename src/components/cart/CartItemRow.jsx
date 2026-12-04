import { Link } from 'react-router-dom';
import { Layers, Trash2, Wrench } from 'lucide-react';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { paths } from '@/routes/routePaths';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { SmartImage } from '@/components/common/media/SmartImage';

/**
 * One line of the server cart (P4.3): a tool, or a package with its tools. Prices are the
 * server's at booking time, shown as they are (R3).
 *
 * @param {{
 *   kind: 'TOOL' | 'PACKAGE',
 *   refId: any,
 *   name: string,
 *   imageUrl?: string | null,
 *   subtitle?: string | null,
 *   hourlyPrice?: number | null,
 *   dailyPrice?: number | null,
 *   deposit?: number | null,
 *   onRemove: () => void,
 *   removing?: boolean,
 * }} props
 */
export function CartItemRow({
  kind,
  refId,
  name,
  imageUrl,
  subtitle,
  hourlyPrice,
  dailyPrice,
  deposit,
  onRemove,
  removing = false,
}) {
  const isTool = kind === CART_ITEM_KIND.TOOL;
  const to = isTool ? paths.tool(refId) : paths.package(refId);
  return (
    <div className="flex gap-4 rounded-card border border-stone-line/70 bg-white p-3 shadow-soft sm:p-4">
      <Link to={to} className="shrink-0" tabIndex={-1} aria-hidden="true">
        {/* contain: the whole tool shows, letterboxed on the stone background. */}
        <SmartImage
          src={imageUrl}
          alt=""
          fit="contain"
          className="h-20 w-24 rounded-control sm:h-24 sm:w-28"
        />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="inline-flex items-center gap-1.5 text-caption text-teal-700">
          {isTool ? (
            <Wrench aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Layers aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {CART_ITEM_KIND.label(kind)}
        </p>
        <Link
          to={to}
          className="font-bold text-ink no-underline hover:text-teal-700 hover:no-underline"
        >
          {name}
        </Link>
        {subtitle ? (
          <p className="truncate text-caption font-normal text-ink-muted">{subtitle}</p>
        ) : null}
        <p className="mt-auto flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          {typeof dailyPrice === 'number' ? (
            <PriceDisplay amount={dailyPrice} unit="/ اليوم" size="sm" className="text-ink" />
          ) : null}
          {typeof hourlyPrice === 'number' ? (
            <PriceDisplay amount={hourlyPrice} unit="/ الساعة" size="sm" />
          ) : null}
          {typeof deposit === 'number' ? (
            <span className="text-caption font-normal text-ink-muted">
              الوديعة <PriceDisplay amount={deposit} size="sm" />
            </span>
          ) : null}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={removing}
        aria-label={`حذف ${name} من السلة`}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center self-start rounded-full text-ink-muted transition hover:bg-status-dangerBg hover:text-status-danger disabled:opacity-50"
      >
        <Trash2 aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}
