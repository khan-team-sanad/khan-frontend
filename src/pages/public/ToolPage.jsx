import { Link, useParams } from 'react-router-dom';
import { CalendarClock, SearchX } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { CART_ITEM_KIND } from '@/constants/cartItemKind';
import { paths } from '@/routes/routePaths';
import { useCategoryNames, useTool, useTools } from '@/hooks/queries/useCatalog';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { ToolCard } from '@/components/common/ToolCard';
import { ToolGallery } from '@/components/common/media/ToolGallery';
import { ConsultTechnicianButton } from '@/components/common/ConsultTechnicianButton';
import { SectionHeading } from '@/components/common/SectionHeading';
import { ToolPricing } from '@/components/tool/ToolPricing';
import { AddToCartButton } from '@/components/tool/AddToCartButton';
import { SafetyVideoSection } from '@/components/tool/SafetyVideoSection';
import { ToolInPackages } from '@/components/tool/ToolInPackages';
import { categoryLink } from '@/components/home/CategoryShowcase';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Reveal } from '@/components/ui/Reveal';
import { ToolAvailabilityBadge } from '@/components/common/ToolAvailabilityBadge';
import { TOOL_AVAILABILITY } from '@/constants/toolAvailability';

/** What the status now means for booking (OQ-37). The chosen slot is checked at checkout. */
const AVAILABILITY_NOTE = Object.freeze({
  [TOOL_AVAILABILITY.RENTED]: 'الأداة مؤجَّرة الآن، وتعود متاحة بعد إرجاعها.',
  [TOOL_AVAILABILITY.UNAVAILABLE]: 'الأداة غير متاحة للحجز حالياً.',
});

function ToolPageSkeleton() {
  return (
    <div role="status" aria-busy="true" className="container-page py-8">
      <span className="sr-only">جارٍ تحميل الأداة…</span>
      <Skeleton className="mb-6 h-4 w-48" />
      <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr]">
        <Skeleton className="aspect-[4/3] w-full rounded-card" />
        <div className="space-y-4">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-20 w-full" />
          <div className="grid grid-cols-2 gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    </div>
  );
}

/** Other tools from the same category (G3), excluding this one. Hidden when there are none. */
function RelatedTools({ tool, categoryNames }) {
  const related = useTools({ categoryId: String(tool.categoryId), pageSize: 5 });
  const items = (related.data?.items ?? [])
    .filter((t) => String(t.id) !== String(tool.id))
    .slice(0, 4);
  if (!items.length) return null;
  return (
    <section aria-labelledby="related-tools" className="container-page py-14">
      <SectionHeading
        id="related-tools"
        eyebrow="من القسم نفسه"
        title="أدوات قد تحتاجها أيضاً"
        action={{ to: categoryLink(tool.categoryId), label: 'كل أدوات القسم' }}
      />
      <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {items.map((t, i) => (
          <Reveal as="li" key={t.id} delay={i * 0.05} className="flex">
            <ToolCard
              tool={t}
              categoryName={categoryNames[String(t.categoryId)]}
              className="w-full"
            />
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/**
 * Tool details (P3.4, G4): photos (primary first), hourly and daily price, deposit,
 * protection fee and what it covers, safe-use video, «اسأل فنّي» (C7) and «أضف إلى السلة».
 * Every amount is shown exactly as the server sends it (acceptance 3, R3).
 */
export default function ToolPage() {
  const { id } = useParams();
  const query = useTool(id);
  const categoryNames = useCategoryNames();

  if (query.isPending) return <ToolPageSkeleton />;

  if (query.isError) {
    const notFound = query.error?.code === ERROR_CODE.NOT_FOUND;
    return (
      <div className="container-page max-w-2xl py-12">
        {notFound ? (
          <>
            <h1 className="sr-only">الأداة غير موجودة</h1>
            <EmptyState
              icon={<SearchX className="h-9 w-9" />}
              title="لم نجد هذه الأداة"
              description="ربما لم تعد متاحة للإيجار، أو تغيّر الرابط."
              action={
                <Button to={paths.tools} variant="secondary">
                  تصفّح الأدوات
                </Button>
              }
            />
          </>
        ) : (
          <ErrorState
            title="تعذّر تحميل الأداة"
            error={query.error}
            onRetry={() => query.refetch()}
            retrying={query.isFetching}
          />
        )}
      </div>
    );
  }

  const tool = query.data;
  const categoryName = categoryNames[String(tool.categoryId)];

  return (
    <>
      <div className="container-page py-6 sm:py-8">
        <Breadcrumbs
          className="mb-6"
          items={[
            { label: 'الرئيسية', to: paths.home },
            { label: 'الأدوات', to: paths.tools },
            ...(categoryName ? [{ label: categoryName, to: categoryLink(tool.categoryId) }] : []),
            { label: tool.name },
          ]}
        />

        <div data-fly-source className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <ToolGallery images={tool.images} name={tool.name} />

          <div className="space-y-6 lg:sticky lg:top-24">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {categoryName ? (
                  <Link
                    to={categoryLink(tool.categoryId)}
                    className="inline-flex rounded-full bg-teal-50 px-3 py-1 text-caption text-teal-700 no-underline hover:no-underline"
                  >
                    {categoryName}
                  </Link>
                ) : null}
                <ToolAvailabilityBadge availability={tool.availability} />
              </div>
              <h1 className="text-display">{tool.name}</h1>
              {tool.preview ? (
                <div role="status" aria-label="جارٍ تحميل التفاصيل" className="space-y-2">
                  <Skeleton className="h-5 w-full" />
                  <Skeleton className="h-5 w-4/5" />
                </div>
              ) : tool.description ? (
                <p className="text-[17px] leading-8 text-ink-muted">{tool.description}</p>
              ) : null}
            </div>

            <div className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft sm:p-6">
              <ToolPricing
                hourlyPrice={tool.hourlyPrice}
                dailyPrice={tool.dailyPrice}
                depositAmount={tool.depositAmount}
                protectionFee={tool.protectionFee}
              />
              <div className="mt-6 space-y-4 border-t border-stone-line/70 pt-6">
                {AVAILABILITY_NOTE[tool.availability?.status] ? (
                  <p className="rounded-control bg-stone px-3 py-2 text-caption font-normal text-ink">
                    {AVAILABILITY_NOTE[tool.availability.status]}
                  </p>
                ) : null}
                <AddToCartButton
                  kind={CART_ITEM_KIND.TOOL}
                  id={tool.id}
                  name={tool.name}
                  unavailable={tool.availability ? !tool.availability.bookable : false}
                />
                <p className="flex items-start gap-2 text-caption font-normal text-ink-muted">
                  <CalendarClock aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  تختار الإيجار بالساعة أو باليوم والمدة عند إتمام الحجز، ويبدأ الوقت حين تستلم
                  الأداة.
                </p>
              </div>
            </div>

            {tool.preview ? (
              <Skeleton className="h-14 rounded-card" />
            ) : (
              <>
                <ConsultTechnicianButton phone={tool.consultPhone} topic={tool.name} />
                <ToolInPackages packages={tool.packages} />
              </>
            )}
          </div>
        </div>
      </div>

      <div className="border-y border-stone-line/70 bg-white py-12">
        <div className="container-page max-w-4xl">
          {tool.preview ? (
            <Skeleton className="aspect-video w-full rounded-card" />
          ) : (
            <SafetyVideoSection
              toolId={tool.id}
              toolName={tool.name}
              videoUrl={tool.safetyVideoUrl}
              consultPhone={tool.consultPhone}
            />
          )}
        </div>
      </div>

      <RelatedTools tool={tool} categoryNames={categoryNames} />
    </>
  );
}
