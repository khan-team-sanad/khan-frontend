import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, EyeOff, Inbox, MapPin, RefreshCw, Wrench } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { appConfig } from '@/config/appConfig';
import { paths } from '@/routes/routePaths';
import { useAcceptRequest, useOpenRequests } from '@/hooks/queries/useRoles';
import { toast } from '@/store/uiStore';
import { rentalScheduleText } from '@/utils/rentalSchedule';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { FormAlert } from '@/components/common/FormAlert';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Reveal } from '@/components/ui/Reveal';

function OpenRequestCard({ request, onAccept, accepting, error }) {
  return (
    <article className="flex flex-col gap-4 rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="ltr-nums text-caption text-ink-muted">{request.bookingCode}</p>
          <p className="mt-1 flex items-center gap-1.5 font-bold">
            <CalendarClock aria-hidden="true" className="h-4 w-4 text-teal-700" />
            {rentalScheduleText(request)}
          </p>
        </div>
        {typeof request.technicianFee === 'number' ? (
          <PriceDisplay amount={request.technicianFee} className="shrink-0 text-ink" />
        ) : null}
      </header>
      {request.areaHint ? (
        <p className="flex items-center gap-1.5 text-caption font-normal">
          <MapPin aria-hidden="true" className="h-4 w-4 text-teal-700" />
          المنطقة: {request.areaHint}
        </p>
      ) : null}
      <ul className="flex flex-wrap gap-2" aria-label="الأدوات">
        {request.tools.map((t, i) => (
          <li
            key={`${t.id}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-stone px-3 py-0.5 text-caption font-normal"
          >
            <Wrench aria-hidden="true" className="h-3 w-3 text-teal-700" />
            {t.name}
          </li>
        ))}
      </ul>
      <p className="flex items-center gap-1.5 text-caption font-normal text-ink-muted">
        <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
        رقم الزبون وعنوانه يظهران بعد القبول.
      </p>
      {error ? <FormAlert>{error.message}</FormAlert> : null}
      <Button
        variant="secondary"
        fullWidth
        onClick={onAccept}
        loading={accepting}
        loadingText="جارٍ القبول…"
      >
        قبول الطلب
      </Button>
    </article>
  );
}

/**
 * Open requests (P8.1, G6, G7): refreshed every 30 s, no customer phone or address before
 * acceptance. First to accept gets it (C1); others see «أخذ فني آخر هذا الطلب» and the
 * request disappears (P8.2). Accepting one's own booking shows OWN_BOOKING (C68).
 */
export default function TechnicianRequestsPage() {
  const navigate = useNavigate();
  const query = useOpenRequests();
  const accept = useAcceptRequest();
  const [cardError, setCardError] = useState({});
  const [gone, setGone] = useState(null);

  const onAccept = (id) => {
    setCardError((s) => ({ ...s, [id]: null }));
    setGone(null);
    accept.mutate(id, {
      onSuccess: (visit) => {
        toast.success('قبلت الطلب', 'تفاصيل الزيارة ورقم الزبون أصبحت متاحة.');
        navigate(paths.technicianVisit(visit.id));
      },
      onError: (error) => {
        // The backend answers a taken request with a plain 409 (C1).
        if (
          error.status === 409 ||
          error.code === ERROR_CODE.REQUEST_ALREADY_TAKEN ||
          error.code === ERROR_CODE.INVALID_STATE
        ) {
          setGone(error.message);
        } else {
          setCardError((s) => ({ ...s, [id]: error }));
        }
      },
    });
  };

  return (
    <div>
      <AdminPageHeader
        title="الطلبات المفتوحة"
        subtitle="تظهر الطلبات بعد نصف ساعة من تأكيد الحجز، وأول فنّي يقبل الطلب يأخذه."
        meta={
          <p className="flex items-center gap-1.5 text-caption font-normal text-ink-muted">
            <RefreshCw
              aria-hidden="true"
              className={query.isFetching ? 'h-3.5 w-3.5 animate-spin' : 'h-3.5 w-3.5'}
            />
            تتحدث كل {appConfig.polling.technicianOpenRequests / 1000} ثانية
          </p>
        }
      />
      {gone ? (
        <FormAlert className="mb-4" title="الطلب لم يعد متاحاً">
          {gone}
        </FormAlert>
      ) : null}
      {query.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-60 rounded-card" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState
          title="تعذّر تحميل الطلبات"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      ) : !query.data.length ? (
        <EmptyState
          icon={<Inbox className="h-9 w-9" />}
          title="لا طلبات مفتوحة الآن"
          description="تتحدث القائمة تلقائياً، فلا حاجة لتحديث الصفحة."
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {query.data.map((r, i) => (
            <Reveal as="li" key={r.id} delay={Math.min(i, 5) * 0.04}>
              <OpenRequestCard
                request={r}
                accepting={accept.isPending && String(accept.variables) === String(r.id)}
                error={cardError[r.id]}
                onAccept={() => onAccept(r.id)}
              />
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
