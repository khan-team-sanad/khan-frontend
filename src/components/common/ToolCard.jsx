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
 * Catalog card (P3.3). Shows the tool's status now as sent by the server (OQ-37); the
 * customer's chosen slot is still checked in the booking (C9). Prices as sent (R3).
 * The whole card links to the tool; the cart toggle sits above the link.
 *
 * @param {{ tool: import('@/api/mappers/catalog').ToolCard, categoryName?: string, eagerImage?: boolean, className?: string }} props
 */
export function ToolCard({ tool, categoryName, eagerImage = false, className }) {
  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft transition duration-200',
        'hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className="relative">
        <SmartImage
          src={tool.imageUrl}
          alt=""
          eager={eagerImage}
          className="aspect-[4/3]"
          imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
        />
        {categoryName ? (
          <span className="absolute start-2 top-2 max-w-[calc(100%-1rem)] truncate rounded-full bg-white/90 px-2.5 py-0.5 text-caption text-teal-700 shadow-soft backdrop-blur sm:start-3 sm:top-3 sm:px-3 sm:py-1">
            {categoryName}
          </span>
        ) : null}
        <ToolAvailabilityBadge
          availability={tool.availability}
          className="absolute bottom-2 start-2 max-w-[calc(100%-1rem)] !whitespace-normal !rounded-xl leading-5 shadow-soft sm:bottom-3 sm:start-3"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3 sm:gap-3 sm:p-4">
        <h3 className="text-body font-bold">
          <Link
            to={paths.tool(tool.id)}
            className="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:no-underline group-hover:text-teal-700"
          >
            {tool.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
          <dl className="space-y-0.5">
            <div>
              <dt className="sr-only">سعر اليوم</dt>
              <dd>
                <PriceDisplay amount={tool.dailyPrice} unit="/ اليوم" className="text-ink" />
              </dd>
            </div>
            <div>
              <dt className="sr-only">سعر الساعة</dt>
              <dd>
                <PriceDisplay amount={tool.hourlyPrice} unit="/ الساعة" size="sm" />
              </dd>
            </div>
          </dl>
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
    <div className="overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft">
      <Skeleton className="aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/4" />
      </div>
    </div>
  );
}
