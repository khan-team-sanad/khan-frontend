import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { usePrefetchPackage } from '@/hooks/queries/usePrefetch';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import { formatPrice } from '@/utils/formatPrice';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddToCartButton } from '@/components/tool/AddToCartButton';

/**
 * Package card (P3.7, Figma S04 «الباقات» 2026-12-04): the picture framed on stone at the
 * start, then the kind line, the name, the description, the tools as chips, a divider, the
 * daily price (bold) and the hourly price, and «احجز الباقة» with the cart toggle.
 * Prices as sent by the server (C11, R3). The whole card links to the package.
 *
 * Figma shows an availability badge and a refundable deposit too; the server sends neither
 * for packages yet, so they are left out rather than invented. A stone-line border keeps the
 * card's edge visible on the stone page (Figma draws it on white).
 *
 * @param {{ pkg: import('@/api/mappers/catalog').Package, className?: string }} props
 */
export function PackageCard({ pkg, className }) {
  const prefetch = usePrefetchPackage();
  return (
    <article
      data-fly-source
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card border border-stone-line bg-white transition duration-200 sm:min-h-[295px] sm:flex-row',
        'hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <div className="flex bg-stone p-4 sm:w-[251px] sm:shrink-0">
        <div className="w-full overflow-hidden rounded-card border border-stone-line bg-white">
          <SmartImage
            src={pkg.imageUrl}
            alt=""
            className="aspect-[4/3] h-full w-full sm:aspect-auto"
            imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
          />
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col p-4">
        <p className="flex items-center gap-1.5 text-xs font-normal text-ink-muted">
          <Layers aria-hidden="true" className="h-4 w-4 text-teal-700" />
          باقة • {formatDuration(pkg.tools.length, 'TOOL')}
        </p>
        <h3 className="mt-2 text-2xl font-bold leading-10">
          <Link
            to={paths.package(pkg.id)}
            {...prefetch(pkg.id)}
            className="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:no-underline group-hover:text-teal-700"
          >
            {pkg.name}
          </Link>
        </h3>
        {pkg.description ? (
          <p className="mt-1.5 line-clamp-2 text-xs font-normal leading-5 text-ink-muted">
            {pkg.description}
          </p>
        ) : null}

        {pkg.tools.length ? (
          <ul className="mt-3 flex flex-wrap gap-2" aria-label="أدوات الباقة">
            {pkg.tools.map((t) => (
              <li
                key={t.id}
                className="inline-flex h-6 items-center gap-1.5 rounded-full border border-stone-line bg-white px-2.5 text-xs font-normal text-ink shadow-soft"
              >
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                {t.name}
              </li>
            ))}
          </ul>
        ) : null}

        <dl className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-stone-line pt-3">
          <div>
            <dt className="sr-only">سعر اليوم</dt>
            <dd className="text-lg font-bold leading-8 text-ink">
              <bdi className="whitespace-nowrap">{formatPrice(pkg.dailyPrice)} / يوم</bdi>
            </dd>
          </div>
          <div>
            <dt className="sr-only">سعر الساعة</dt>
            <dd className="text-xs font-normal leading-5 text-ink-muted">
              <bdi className="whitespace-nowrap">{formatPrice(pkg.hourlyPrice)} / ساعة</bdi>
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex items-center gap-2 pt-4">
          <AddToCartButton
            kind={CART_ITEM_KIND.PACKAGE}
            id={pkg.id}
            name={pkg.name}
            variant="book"
            bookLabel="احجز الباقة"
          />
          <AddToCartButton
            kind={CART_ITEM_KIND.PACKAGE}
            id={pkg.id}
            name={pkg.name}
            variant="icon"
          />
        </div>
      </div>
    </article>
  );
}

/** Loading placeholder with the card's shape (R8). */
export function PackageCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-stone-line bg-white sm:min-h-[295px] sm:flex-row">
      <div className="bg-stone p-4 sm:w-[251px]">
        <Skeleton className="aspect-[4/3] h-full w-full rounded-card sm:aspect-auto" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="mt-auto h-10 w-full" />
      </div>
    </div>
  );
}
