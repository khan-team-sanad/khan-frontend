import { Link } from 'react-router-dom';
import { PlayCircle, VideoOff } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { VideoPlayer } from '@/components/common/media/VideoPlayer';
import { ConsultTechnicianButton } from '@/components/common/ConsultTechnicianButton';

/**
 * Safe-use video (G4). Without a video: a clear notice and the consult button (OQ-20).
 *
 * @param {{ toolId: string|number, toolName: string, videoUrl: string | null, consultPhone?: string | null, headingLevel?: 'h2' | 'h1', showPageLink?: boolean }} props
 */
export function SafetyVideoSection({
  toolId,
  toolName,
  videoUrl,
  consultPhone,
  headingLevel: Heading = 'h2',
  showPageLink = true,
}) {
  return (
    <section aria-labelledby={`safety-${toolId}`} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">قبل أن تبدأ</p>
          <Heading id={`safety-${toolId}`} className="text-heading">
            فيديو الاستخدام الآمن
          </Heading>
        </div>
        {videoUrl && showPageLink ? (
          <Link to={paths.toolSafety(toolId)} className="inline-flex items-center gap-1.5">
            <PlayCircle aria-hidden="true" className="h-4 w-4" />
            افتحه في صفحة مستقلة
          </Link>
        ) : null}
      </div>

      {videoUrl ? (
        <VideoPlayer url={videoUrl} title={`فيديو الاستخدام الآمن: ${toolName}`} />
      ) : (
        <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-stone-line bg-white p-6 sm:flex-row sm:items-center">
          <span
            aria-hidden="true"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-stone text-ink-muted"
          >
            <VideoOff className="h-7 w-7" />
          </span>
          <div className="flex-1 space-y-1">
            <p className="font-bold">لا يتوفر فيديو لهذه الأداة</p>
            <p className="text-ink-muted">إن كان عندك سؤال عن طريقة استعمالها، اسأل فنّياً.</p>
          </div>
          <ConsultTechnicianButton phone={consultPhone} topic={toolName} variant="quiet" />
        </div>
      )}
    </section>
  );
}
