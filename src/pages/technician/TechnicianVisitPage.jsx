import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CalendarClock,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  SearchX,
  Wrench,
} from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useCompleteVisit, useVisit } from '@/hooks/queries/useRoles';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { rentalScheduleText } from '@/utils/rentalSchedule';
import { telLink, whatsappLink } from '@/utils/contactLinks';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, buttonClasses } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

/**
 * A visit after acceptance (P8.3, G6, G7): the address with a link to open it in maps, the
 * time, the tools, the customer's phone with a call button, and «تم التنفيذ».
 * There is deliberately no cancel button (C18).
 */
export default function TechnicianVisitPage() {
  const { id } = useParams();
  const query = useVisit(id);
  const complete = useCompleteVisit(id);
  const [confirming, setConfirming] = useState(false);

  if (query.isPending) return <Skeleton className="h-96 max-w-3xl rounded-card" />;
  if (query.isError) {
    return query.error?.code === ERROR_CODE.NOT_FOUND ? (
      <EmptyState
        icon={<SearchX className="h-9 w-9" />}
        title="لم نجد هذه الزيارة"
        action={
          <Button to={paths.technicianVisits} variant="secondary">
            زياراتي
          </Button>
        }
      />
    ) : (
      <ErrorState error={query.error} onRetry={() => query.refetch()} />
    );
  }
  const v = query.data;
  const accepted = v.status === TECHNICIAN_REQUEST_STATUS.ACCEPTED;
  const located = Number.isFinite(v.lat) && Number.isFinite(v.lng);
  const mapsUrl = located
    ? `https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`
    : null;

  return (
    <div className="max-w-3xl">
      <AdminPageHeader
        breadcrumbs={[{ label: 'زياراتي', to: paths.technicianVisits }, { label: v.bookingCode }]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="ltr-nums">{v.bookingCode}</span>
            <StatusBadge
              domain={STATUS_DOMAIN.TECH_REQUEST}
              value={v.status}
              className="px-3 py-1 text-body"
            />
          </span>
        }
        subtitle={v.acceptedAt ? `قبلتها ${formatDate(v.acceptedAt)}` : undefined}
      />

      <div className="space-y-4">
        <section className="overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft">
          <div className="flex items-start gap-3 p-5">
            <span
              aria-hidden="true"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700"
            >
              <MapPin className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <p className="text-caption text-ink-muted">العنوان</p>
              <p className="font-bold">
                {v.address ?? 'يستلم الزبون الأدوات من المقر. تواصل معه لتحديد مكان الزيارة.'}
              </p>
            </div>
          </div>
          {mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 border-t border-stone-line/70 bg-stone/50 py-3 font-semibold no-underline hover:bg-teal-50 hover:no-underline"
            >
              <Navigation aria-hidden="true" className="h-4 w-4" />
              افتح الموقع في الخرائط
            </a>
          ) : null}
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
            <p className="flex items-center gap-1.5 text-caption text-ink-muted">
              <CalendarClock aria-hidden="true" className="h-4 w-4" />
              الموعد
            </p>
            <p className="mt-1 font-bold">{rentalScheduleText(v)}</p>
          </section>
          <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
            <p className="flex items-center gap-1.5 text-caption text-ink-muted">
              <Phone aria-hidden="true" className="h-4 w-4" />
              الزبون
            </p>
            {v.customerName ? <p className="mt-1 font-bold">{v.customerName}</p> : null}
            <p className="ltr-nums mt-1 font-bold">{v.customerPhone ?? '—'}</p>
            {v.customerPhone ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={telLink(v.customerPhone)}
                  className={buttonClasses({
                    variant: 'secondary',
                    size: 'sm',
                    className: 'no-underline hover:no-underline',
                  })}
                >
                  <Phone aria-hidden="true" className="h-4 w-4" />
                  <span>اتصال</span>
                </a>
                <a
                  href={whatsappLink(v.customerPhone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonClasses({
                    variant: 'quiet',
                    size: 'sm',
                    className: 'no-underline hover:no-underline',
                  })}
                >
                  <MessageCircle aria-hidden="true" className="h-4 w-4" />
                  <span>واتساب</span>
                </a>
              </div>
            ) : null}
          </section>
        </div>

        <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
          <p className="mb-3 flex items-center gap-1.5 text-caption text-ink-muted">
            <Wrench aria-hidden="true" className="h-4 w-4" />
            الأدوات
          </p>
          <ul className="flex flex-wrap gap-2">
            {v.tools.map((t, i) => (
              <li key={`${t.id}-${i}`} className="rounded-full bg-stone px-3 py-1 font-semibold">
                {t.name}
              </li>
            ))}
          </ul>
        </section>

        {accepted ? (
          <Button
            size="lg"
            fullWidth
            onClick={() => {
              complete.reset();
              setConfirming(true);
            }}
            startIcon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
          >
            تم التنفيذ
          </Button>
        ) : v.completedAt ? (
          <p className="flex items-center justify-center gap-2 rounded-card bg-status-availableBg p-4 font-bold text-status-available">
            <CheckCircle2 aria-hidden="true" className="h-5 w-5" />
            نُفّذت {formatDate(v.completedAt)}
          </p>
        ) : null}
      </div>

      {confirming ? (
        <ConfirmDialog
          open
          onClose={() => setConfirming(false)}
          onConfirm={() =>
            complete.mutate(undefined, {
              onSuccess: () => {
                toast.success('سُجّل التنفيذ');
                setConfirming(false);
              },
            })
          }
          title="تأكيد تنفيذ الزيارة؟"
          description="تُسجَّل الزيارة منفّذة، ثم تصرف الإدارة مستحقك."
          confirmLabel="نعم، نفّذتها"
          loading={complete.isPending}
          error={complete.error}
        />
      ) : null}
    </div>
  );
}
