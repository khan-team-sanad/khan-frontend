import { Link } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { paths } from '@/routes/routePaths';
import { usePrefetchTool } from '@/hooks/queries/usePrefetch';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { cn } from '@/utils/cn';
import { formatPrice } from '@/utils/formatPrice';
import { ToolAvailabilityBadge } from '@/components/common/ToolAvailabilityBadge';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddToCartButton } from '@/components/tool/AddToCartButton';

/** An amount as sent (R3): the number in bold, then the currency and unit in muted text. */
function CardPrice({ amount, unit, className }) {
  return (
    <span className="inline-flex items-baseline gap-1">
      <bdi className={cn('whitespace-nowrap font-bold text-ink', className)}>
        {formatPrice(amount, { withCurrency: false })}
      </bdi>
      <span className="whitespace-nowrap text-xs font-normal leading-5 text-ink-muted">
        {appConfig.currency.label}
        {unit ? ` / ${unit}` : ''}
      </span>
    </span>
  );
}

/**
 * Catalog card (P3.3, UI/UX design 2026-12-03): the picture inset in the card with the
 * category on it, the name, the hourly and daily prices side by side on stone, the refundable
 * deposit, then «احجز الآن» and the cart toggle. Shows the tool's status now as sent by the
 * server (OQ-37); the chosen slot is still checked in the booking (C9). Amounts as sent (R3).
 * The whole card links to the tool; the two buttons sit above the link.
 *
 * @param {{ tool: import('@/api/mappers/catalog').ToolCard, categoryName?: string, eagerImage?: boolean, className?: string }} props
 */
export function ToolCard({ tool, categoryName, eagerImage = false, className }) {
  const prefetch = usePrefetchTool();
  return (
    <article
      data-fly-source
      className={cn(
        'group relative flex flex-col gap-3 rounded-[20px] border border-stone-line bg-white p-5 transition duration-200',
        'hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-control">
        <SmartImage
          src={tool.imageUrl}
          alt=""
          eager={eagerImage}
          fit="contain"
          className="h-[208px]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
        />
        {categoryName ? (
          <span className="absolute start-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-white px-2 py-1 text-xs font-bold leading-5 text-orange-700">
            {categoryName}
          </span>
        ) : null}
        <ToolAvailabilityBadge
          availability={tool.availability}
          className="absolute bottom-3 start-3 max-w-[calc(100%-1.5rem)] !whitespace-normal !rounded-xl leading-5 shadow-soft"
        />
      </div>

      <h3 className="text-base font-bold leading-7">
        <Link
          to={paths.tool(tool.id)}
          {...prefetch(tool.id)}
          className="text-ink no-underline after:absolute after:inset-0 after:rounded-[20px] after:content-[''] hover:no-underline group-hover:text-teal-700"
        >
          {tool.name}
        </Link>
      </h3>

      <dl className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 gap-y-1 rounded-control bg-stone px-3 py-2">
        <div>
          <dt className="sr-only">سعر الساعة</dt>
          <dd>
            <CardPrice amount={tool.hourlyPrice} unit="ساعة" className="text-lg leading-8" />
          </dd>
        </div>
        <div>
          <dt className="sr-only">سعر اليوم</dt>
          <dd>
            <CardPrice amount={tool.dailyPrice} unit="يوم" className="text-sm leading-6" />
          </dd>
        </div>
      </dl>

      {typeof tool.depositAmount === 'number' ? (
        <p className="flex items-baseline gap-1 text-xs font-normal leading-5 text-ink-muted">
          تأمين مسترد:
          <bdi className="whitespace-nowrap font-bold text-ink">
            {formatPrice(tool.depositAmount)}
          </bdi>
        </p>
      ) : null}

      <div className="mt-auto flex items-center gap-2">
        <AddToCartButton
          kind={CART_ITEM_KIND.TOOL}
          id={tool.id}
          name={tool.name}
          variant="book"
          unavailable={tool.availability ? !tool.availability.bookable : false}
        />
        <AddToCartButton
          kind={CART_ITEM_KIND.TOOL}
          id={tool.id}
          name={tool.name}
          variant="icon"
          unavailable={tool.availability ? !tool.availability.bookable : false}
        />
      </div>
    </article>
  );
}

/** Loading placeholder with the card's exact shape (R8). */
export function ToolCardSkeleton() {
  return (
    <div className="flex flex-col gap-3 rounded-[20px] border border-stone-line bg-white p-5">
      <Skeleton className="h-[208px] rounded-control" />
      <Skeleton className="h-7 w-2/3" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-5 w-1/3" />
      <Skeleton className="h-10 w-full" />
    </div>
  );
}
