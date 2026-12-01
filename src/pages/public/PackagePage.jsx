import { useParams } from 'react-router-dom';
import { Info, Layers, SearchX } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { paths } from '@/routes/routePaths';
import { usePackage } from '@/hooks/queries/useCatalog';
import { formatDuration } from '@/utils/formatDuration';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ConsultTechnicianButton } from '@/components/common/ConsultTechnicianButton';
import { SmartImage } from '@/components/common/media/SmartImage';
import { PackageContents } from '@/components/packages/PackageContents';
import { ToolPricing } from '@/components/tool/ToolPricing';
import { AddToCartButton } from '@/components/tool/AddToCartButton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Package details (P3.7): its tools and its own price (C11), shown as sent by the server.
 * Deposits and protection are per tool and appear in the quote at checkout (C15, C24);
 * a tool that is unavailable at the chosen time splits the package (C14).
 */
export default function PackagePage() {
  const { id } = useParams();
  const query = usePackage(id);

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="container-page py-8">
        <span className="sr-only">جارٍ تحميل الباقة…</span>
        <Skeleton className="mb-6 h-4 w-48" />
        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
          <Skeleton className="aspect-[4/3] w-full rounded-card" />
          <div className="space-y-4">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-28 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (query.isError) {
    const notFound = query.error?.code === ERROR_CODE.NOT_FOUND;
    return (
      <div className="container-page max-w-2xl py-12">
        {notFound ? (
          <>
            <h1 className="sr-only">الباقة غير موجودة</h1>
            <EmptyState
              icon={<SearchX className="h-9 w-9" />}
              title="لم نجد هذه الباقة"
              description="ربما لم تعد متاحة، أو تغيّر الرابط."
              action={
                <Button to={paths.packages} variant="secondary">
                  كل الباقات
                </Button>
              }
            />
          </>
        ) : (
          <ErrorState
            title="تعذّر تحميل الباقة"
            error={query.error}
            onRetry={() => query.refetch()}
            retrying={query.isFetching}
          />
        )}
      </div>
    );
  }

  const pkg = query.data;

  return (
    <div className="container-page space-y-14 py-6 sm:py-8">
      <div>
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: 'الرئيسية', to: paths.home },
            { label: 'الباقات', to: paths.packages },
            { label: pkg.name },
          ]}
        />
        <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <SmartImage
            src={pkg.imageUrl}
            alt={pkg.name}
            eager
            className="aspect-[4/3] rounded-card border border-stone-line/70 shadow-soft"
          />

          <div className="space-y-6 lg:sticky lg:top-24">
            <div className="space-y-3">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-caption text-teal-700">
                <Layers aria-hidden="true" className="h-4 w-4" />
                باقة · {formatDuration(pkg.tools.length, 'TOOL')}
              </p>
              <h1 className="text-display">{pkg.name}</h1>
              {pkg.description ? (
                <p className="text-[17px] leading-8 text-ink-muted">{pkg.description}</p>
              ) : null}
            </div>

            <div className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft sm:p-6">
              <ToolPricing hourlyPrice={pkg.hourlyPrice} dailyPrice={pkg.dailyPrice} />
              <div className="mt-6 space-y-4 border-t border-stone-line/70 pt-6">
                <AddToCartButton kind={CART_ITEM_KIND.PACKAGE} id={pkg.id} name={pkg.name} />
                <div className="flex items-start gap-2 rounded-control bg-stone p-3 text-caption font-normal text-ink-muted">
                  <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <p>
                    الوديعة ورسم الحماية لكل أداة في الباقة، وتظهر في عرض السعر عند إتمام الحجز. وإن
                    تعذّرت إحدى أدواتها في موعدك، تُحسب المتاحة منها بأسعارها المنفردة.
                  </p>
                </div>
              </div>
            </div>

            <ConsultTechnicianButton topic={pkg.name} />
          </div>
        </div>
      </div>

      <PackageContents tools={pkg.tools} />
    </div>
  );
}
