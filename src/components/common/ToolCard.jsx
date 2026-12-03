import { Link } from 'react-router-dom';
import { paths } from '@/routes/routePaths';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { ToolAvailabilityBadge } from '@/components/common/ToolAvailabilityBadge';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddToCartButton } from '@/components/tool/AddToCartButton';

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
  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-card border border-stone-line/70 bg-white p-3 shadow-soft transition duration-200',
        'hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-control">
        <SmartImage
          src={tool.imageUrl}
          alt=""
          eager={eagerImage}
          className="aspect-[4/3]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
        />
        {categoryName ? (
          <span className="absolute start-2.5 top-2.5 max-w-[calc(100%-1.25rem)] truncate rounded-full bg-white px-3 py-1 text-caption text-ink shadow-soft">
            {categoryName}
          </span>
        ) : null}
        <ToolAvailabilityBadge
          availability={tool.availability}
          className="absolute bottom-2.5 start-2.5 max-w-[calc(100%-1.25rem)] !whitespace-normal !rounded-xl leading-5 shadow-soft"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 px-1 pt-4">
        <h3 className="text-lg font-bold leading-7">
          <Link
            to={paths.tool(tool.id)}
            className="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:no-underline group-hover:text-teal-700"
          >
            {tool.name}
          </Link>
        </h3>

        <dl className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-control bg-stone px-3 py-2.5">
          <div>
            <dt className="sr-only">سعر الساعة</dt>
            <dd>
              <PriceDisplay
                amount={tool.hourlyPrice}
                unit="/ ساعة"
                className="text-lg font-extrabold text-ink"
              />
            </dd>
          </div>
          <div>
            <dt className="sr-only">سعر اليوم</dt>
            <dd>
              <PriceDisplay amount={tool.dailyPrice} unit="/ يوم" size="sm" className="text-ink" />
            </dd>
          </div>
        </dl>

        {typeof tool.depositAmount === 'number' ? (
          <p className="flex items-baseline gap-1 text-caption font-normal text-ink-muted">
            تأمين مسترد:
            <PriceDisplay amount={tool.depositAmount} size="sm" className="font-bold text-ink" />
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-2 pt-1">
          <AddToCartButton
            kind={CART_ITEM_KIND.TOOL}
            id={tool.id}
            name={tool.name}
            variant="book"
          />
          <AddToCartButton
            kind={CART_ITEM_KIND.TOOL}
            id={tool.id}
            name={tool.name}
            variant="icon"
          />
        </div>
      </div>
    </article>
  );
}

/** Loading placeholder with the card's exact shape (R8). */
export function ToolCardSkeleton() {
  return (
    <div className="rounded-card border border-stone-line/70 bg-white p-3 shadow-soft">
      <Skeleton className="aspect-[4/3] rounded-control" />
      <div className="space-y-3 px-1 pt-4">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-11 w-full" />
      </div>
    </div>
  );
}
