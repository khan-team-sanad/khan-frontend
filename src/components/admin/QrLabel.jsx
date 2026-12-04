import { Printer, Video } from 'lucide-react';
import { useSafetyQr } from '@/hooks/queries/useAdminManage';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * Printable tool card (P7.10, G5, C86): the QR image is the backend's
 * (GET /admin/tools/:id/safety-video-qr) and opens the tool's safety video. Printing hides
 * everything but the card (`.print-area`). The QR points at the video, so with no video
 * (`hasVideo` false) it is not requested: the card says to upload one first.
 *
 * @param {{ toolId: any, toolName: string, hasVideo: boolean }} props
 */
export function QrLabel({ toolId, toolName, hasVideo }) {
  const qr = useSafetyQr(toolId, { enabled: hasVideo });

  if (!hasVideo) {
    return (
      <EmptyState
        icon={<Video className="h-9 w-9" />}
        title="لا يوجد فيديو بعد"
        description="رمز QR يفتح فيديو الاستخدام الآمن. ارفع الفيديو من قسم «فيديو الاستخدام الآمن»، فتظهر البطاقة هنا جاهزة للطباعة."
      />
    );
  }

  if (qr.isPending) {
    return (
      <div role="status" aria-busy="true" className="mx-auto w-[300px]">
        <span className="sr-only">جارٍ تجهيز رمز QR…</span>
        <Skeleton className="h-[340px] rounded-card" />
      </div>
    );
  }
  if (qr.isError) {
    return (
      <ErrorState
        title="تعذّر تحميل رمز QR"
        error={qr.error}
        onRetry={() => qr.refetch()}
        retrying={qr.isFetching}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="print-area mx-auto flex w-[300px] flex-col items-center gap-3 rounded-card border-2 border-ink bg-white p-5 text-center">
        <Logo variant="mark" className="h-10 text-ink" />
        <p className="text-heading">{toolName}</p>
        <img
          src={qr.data.src}
          alt={`رمز QR لفيديو الاستخدام الآمن: ${toolName}`}
          width={180}
          height={180}
          className="h-[180px] w-[180px]"
        />
        <p className="text-caption">امسح الرمز لمشاهدة فيديو الاستخدام الآمن</p>
        {qr.data.safetyVideoUrl ? (
          <p className="ltr-nums break-all text-[10px] text-ink-muted">{qr.data.safetyVideoUrl}</p>
        ) : null}
      </div>
      <div className="flex justify-center">
        <Button
          variant="quiet"
          onClick={() => window.print()}
          startIcon={<Printer aria-hidden="true" className="h-4 w-4" />}
        >
          طباعة البطاقة
        </Button>
      </div>
    </div>
  );
}
