import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Banknote, SearchX } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { paths } from '@/routes/routePaths';
import { usePackage } from '@/hooks/queries/useCatalog';
import { formatPrice } from '@/utils/formatPrice';
import { SmartImage } from '@/components/common/media/SmartImage';
import { PackageContents } from '@/components/packages/PackageContents';
import { AddToCartButton } from '@/components/tool/AddToCartButton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Package details (P3.7): its tools and its own price (C11), shown as sent by the server.
 * Deposits and protection are per tool and appear in the quote at checkout (C15, C24);
 * a tool that is unavailable at the chosen time splits the package (C14).
 *
 * Layout: Figma S05 (2026-12-04). The design's availability badge, deposit and protection
 * boxes, per-tool lines and «today only / no discounts» note are left out: the server sends
 * no such data for packages, and booking is not limited to today (C9).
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
    <>
      {/* Figma S05 top band: ink, 32px padding, a 12-column grid with the picture on 5 columns
          and the info on 7: back link, name, the tools in a line, the price box and the actions. */}
      <section aria-labelledby="package-title" className="bg-ink text-stone">
        <div className="mx-auto grid w-full max-w-[1328px] gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Link
              to={paths.packages}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-stone/80 no-underline hover:text-teal-300 hover:no-underline"
            >
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
              الباقات الجاهزة
            </Link>
            <h1
              id="package-title"
              className="mt-3 text-[28px] font-bold leading-10 text-teal-50 sm:text-[32px] sm:leading-[42px]"
            >
              {pkg.name}
            </h1>
            {pkg.tools.length ? (
              <p className="mt-2 text-base font-normal leading-[26px] text-stone/80">
                {pkg.tools.map((t) => t.name).join(' + ')}
              </p>
            ) : null}

            <dl className="mt-4 grid gap-3 py-2 sm:grid-cols-3">
              <div className="rounded-card border border-white/15 bg-white/[0.06] p-3">
                <dt className="text-xs font-normal leading-5 text-stone/70">أجرة اليوم / الساعة</dt>
                <dd className="mt-1">
                  <bdi className="block whitespace-nowrap text-lg font-bold leading-[26px] text-teal-50">
                    {formatPrice(pkg.dailyPrice)} / يوم
                  </bdi>
                  <bdi className="block whitespace-nowrap text-xs font-normal leading-5 text-stone/70">
                    أو {formatPrice(pkg.hourlyPrice)} / ساعة
                  </bdi>
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <AddToCartButton
                kind={CART_ITEM_KIND.PACKAGE}
                id={pkg.id}
                name={pkg.name}
                variant="book"
                primary
                bookLabel="احجز الباقة الآن"
                className="!h-12 !min-h-12 !w-auto !px-6 !text-base"
              />
              <AddToCartButton
                kind={CART_ITEM_KIND.PACKAGE}
                id={pkg.id}
                name={pkg.name}
                variant="toggle"
                className="h-12 rounded-control border border-white/40 px-5 text-sm font-bold text-teal-50 hover:border-teal-300 hover:text-teal-300 aria-pressed:border-teal-300"
              />
            </div>
          </div>

          <SmartImage
            src={pkg.imageUrl}
            alt={pkg.name}
            eager
            className="aspect-[16/9] w-full rounded-[24px] border border-white/15 order-first lg:order-none lg:col-span-5 lg:aspect-auto lg:h-[288px]"
          />
        </div>
      </section>

      <div className="container-page space-y-10 py-10 lg:py-[42px]">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <PackageContents tools={pkg.tools} />

          {pkg.description ? (
            <section
              aria-labelledby="package-uses"
              className="rounded-[24px] border border-stone-line bg-white p-5"
            >
              <h2
                id="package-uses"
                className="rounded-control border border-stone-line bg-stone/60 py-2 text-center text-sm font-bold"
              >
                الاستخدامات
              </h2>
              <p className="mt-4 text-sm font-normal leading-6 text-ink-muted">{pkg.description}</p>
              <p className="mt-4 flex items-center gap-2 text-xs font-normal text-ink">
                <Banknote aria-hidden="true" className="h-4 w-4 shrink-0 text-teal-700" />
                الدفع نقداً عند الاستلام من المقر أو عند التوصيل
              </p>
            </section>
          ) : null}
        </div>

        <section aria-labelledby="package-before">
          <h2 id="package-before" className="text-lg font-bold leading-7">
            قبل إضافة الباقة
          </h2>
          <p className="mt-2 text-sm font-normal leading-6 text-ink-muted">
            الوديعة ورسم الحماية لكل أداة في الباقة، وتظهر في عرض السعر عند إتمام الحجز. وإن تعذّرت
            إحدى أدواتها في موعدك، تُحسب المتاحة منها بأسعارها المنفردة.
          </p>
        </section>
      </div>
    </>
  );
}
