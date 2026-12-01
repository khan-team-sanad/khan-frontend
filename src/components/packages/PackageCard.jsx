import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/formatDuration';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { SmartImage } from '@/components/common/media/SmartImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { AddToCartButton } from '@/components/tool/AddToCartButton';

/**
 * Package card (P3.7): its tools, its own price as sent by the server (C11, R3).
 * @param {{ pkg: import('@/api/mappers/catalog').Package, className?: string }} props
 */
export function PackageCard({ pkg, className }) {
  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft transition duration-200 sm:flex-row',
        'hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <SmartImage
        src={pkg.imageUrl}
        alt=""
        className="aspect-[16/10] sm:aspect-auto sm:w-2/5 sm:shrink-0"
        imgClassName="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:group-hover:scale-100"
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <p className="inline-flex items-center gap-1.5 text-caption text-teal-700">
          <Layers aria-hidden="true" className="h-4 w-4" />
          باقة · {formatDuration(pkg.tools.length, 'TOOL')}
        </p>
        <h3 className="text-heading">
          <Link
            to={paths.package(pkg.id)}
            className="text-ink no-underline after:absolute after:inset-0 after:content-[''] hover:no-underline group-hover:text-teal-700"
          >
            {pkg.name}
          </Link>
        </h3>
        {pkg.description ? <p className="line-clamp-2 text-ink-muted">{pkg.description}</p> : null}
        <ul className="flex flex-wrap gap-2" aria-label="أدوات الباقة">
          {pkg.tools.map((t) => (
            <li
              key={t.id}
              className="rounded-full border border-stone-line bg-stone px-3 py-0.5 text-caption font-normal"
            >
              {t.name}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-end justify-between gap-2 border-t border-stone-line/70 pt-3">
          <div className="flex flex-col gap-0.5">
            <PriceDisplay amount={pkg.dailyPrice} unit="/ اليوم" className="text-ink" />
            <PriceDisplay amount={pkg.hourlyPrice} unit="/ الساعة" size="sm" />
          </div>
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

export function PackageCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft sm:flex-row">
      <Skeleton className="aspect-[16/10] rounded-none sm:aspect-auto sm:h-auto sm:w-2/5" />
      <div className="flex-1 space-y-3 p-5">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-7 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
    </div>
  );
}
