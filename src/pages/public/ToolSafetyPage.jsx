import { Link, useParams } from 'react-router-dom';
import { ArrowRight, SearchX, VideoOff } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { paths } from '@/routes/routePaths';
import { useTool } from '@/hooks/queries/useCatalog';
import { VideoPlayer } from '@/components/common/media/VideoPlayer';
import { ConsultTechnicianButton } from '@/components/common/ConsultTechnicianButton';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Safe-use page opened by the QR code printed on the tool card (P3.5, G5): the video
 * first, on a dark stage, then the consult button (C7). Without a video: a clear notice
 * and the consult button (OQ-20).
 */
export default function ToolSafetyPage() {
  const { id } = useParams();
  const query = useTool(id);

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
              description="ربما لم تعد متاحة، أو تغيّر الرابط."
              action={
                <Button to={paths.tools} variant="secondary">
                  تصفّح الأدوات
                </Button>
              }
            />
          </>
        ) : (
          <ErrorState
            title="تعذّر تحميل الفيديو"
            error={query.error}
            onRetry={() => query.refetch()}
            retrying={query.isFetching}
          />
        )}
      </div>
    );
  }

  const tool = query.data;

  return (
    <section className="relative overflow-hidden bg-ink text-stone">
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-0 text-teal/10"
      />
      <div className="container-page relative max-w-4xl space-y-6 py-8 sm:py-12">
        {tool ? (
          <Link
            to={paths.tool(tool.id)}
            className="inline-flex items-center gap-1.5 text-teal-300 no-underline hover:underline"
          >
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
            صفحة الأداة
          </Link>
        ) : (
          <Skeleton className="h-5 w-24 bg-white/10" />
        )}

        <div className="space-y-2">
          <p className="text-caption text-teal-300">الاستخدام الآمن</p>
          {tool ? (
            <h1 className="text-display text-white">{tool.name}</h1>
          ) : (
            <Skeleton className="h-12 w-1/2 bg-white/10" />
          )}
        </div>

        {query.isPending ? (
          <div role="status" aria-busy="true">
            <span className="sr-only">جارٍ تحميل الفيديو…</span>
            <Skeleton className="aspect-video w-full rounded-card bg-white/10" />
          </div>
        ) : tool.safetyVideoUrl ? (
          <VideoPlayer url={tool.safetyVideoUrl} title={`فيديو الاستخدام الآمن: ${tool.name}`} />
        ) : (
          <div className="flex flex-col items-center gap-3 rounded-card border border-white/15 bg-white/5 px-6 py-12 text-center">
            <VideoOff aria-hidden="true" className="h-10 w-10 text-teal-300" />
            <p className="text-heading text-white">لا يتوفر فيديو لهذه الأداة</p>
            <p className="text-stone/80">إن كان عندك سؤال عن طريقة استعمالها، اسأل فنّياً.</p>
          </div>
        )}

        {tool ? (
          <div className="flex flex-col gap-4 rounded-card border border-white/15 bg-white/5 p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-stone/90">عندك سؤال قبل أن تبدأ؟</p>
            <ConsultTechnicianButton phone={tool.consultPhone} topic={tool.name} variant="onDark" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
