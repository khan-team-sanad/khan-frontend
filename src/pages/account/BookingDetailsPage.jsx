import { useParams } from 'react-router-dom';
import {
  Ban,
  Building2,
  CalendarDays,
  Clock4,
  MapPin,
  Phone,
  SearchX,
  Truck,
  UserRound,
} from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { CANCEL_REASON } from '@/constants/cancelReason';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useBooking } from '@/hooks/queries/useBookings';
import { useConfigPublic } from '@/hooks/queries/useCatalog';
import { formatDate } from '@/utils/formatDate';
import { telLink } from '@/utils/contactLinks';
import { formatDuration } from '@/utils/formatDuration';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { PriceBreakdown } from '@/components/common/PriceBreakdown';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BookingItemsList } from '@/components/booking/BookingItemsList';
import { CustomerCancelAction } from '@/components/booking/CustomerCancelAction';
import { TechnicianRequestCard } from '@/components/booking/TechnicianRequestCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function Panel({ title, icon: Icon, children }) {
  return (
    <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
      <h2 className="mb-4 flex items-center gap-2 font-bold">
        <Icon aria-hidden="true" className="h-5 w-5 text-teal-700" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2 first:pt-0 last:pb-0">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

/**
 * Booking details for its customer (P5.2): state, schedule, fulfilment (with the driver if
 * the admin entered one, OQ-12), tools and their return results, technician request, price
 * lines and, if cancelled, why and when. Only the timestamps stored on the booking are shown
 * (the full history is deferred, §2.4). No «extend» anywhere (C37).
 */
/** Price sections from the booking's lines, every amount as the server sent it (R3). */
function bookingSections(b) {
  const line = (key, label, amount) => ({ id: key, label, amount });
  const withProtection = b.items.filter((i) => i.protectionFeeAtBooking);
  return [
    {
      id: 'rent',
      title: 'الإيجار',
      lines: b.items.map((i) => line(`r-${i.id}`, i.toolName, i.priceAtBooking)),
    },
    {
      id: 'deposits',
      title: 'الودائع (تُسترد عند الإرجاع السليم)',
      lines: b.items.map((i) => line(`d-${i.id}`, i.toolName, i.depositAmountAtBooking)),
    },
    {
      id: 'protection',
      title: 'رسوم الحماية (غير مستردة)',
      lines: withProtection.map((i) => line(`p-${i.id}`, i.toolName, i.protectionFeeAtBooking)),
    },
    {
      id: 'delivery',
      title: 'التوصيل والاستلام',
      lines: [
        b.delivery?.deliveryAmount ? line('del', 'التوصيل', b.delivery.deliveryAmount) : null,
        b.delivery?.collectionAmount ? line('col', 'الاستلام', b.delivery.collectionAmount) : null,
      ].filter(Boolean),
    },
  ].filter((section) => section.lines.length);
}

export default function BookingDetailsPage() {
  const { id } = useParams();
  const query = useBooking(id);
  const config = useConfigPublic();

  if (query.isPending) {
    return (
      <div className="container-page py-8" role="status" aria-busy="true">
        <span className="sr-only">جارٍ تحميل الحجز…</span>
        <Skeleton className="h-4 w-48" />
        <Skeleton className="mt-4 h-24 w-full rounded-card" />
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      </div>
    );
  }
  if (query.isError) {
    const missing = [ERROR_CODE.NOT_FOUND, ERROR_CODE.FORBIDDEN].includes(query.error?.code);
    return (
      <div className="container-page max-w-2xl py-12">
        {missing ? (
          <>
            <h1 className="sr-only">الحجز غير موجود</h1>
            <EmptyState
              icon={<SearchX className="h-9 w-9" />}
              title="لم نجد هذا الحجز"
              description="ربما الرابط غير صحيح، أو الحجز ليس في حسابك."
              action={
                <Button to={paths.accountBookings} variant="secondary">
                  حجوزاتي
                </Button>
              }
            />
          </>
        ) : (
          <ErrorState
            title="تعذّر تحميل الحجز"
            error={query.error}
            onRetry={() => query.refetch()}
            retrying={query.isFetching}
          />
        )}
      </div>
    );
  }

  const b = query.data;
  const delivery = b.delivery;
  const handoverAt = b.items.find((i) => i.handoverAt)?.handoverAt ?? null;
  const returnedAt = b.items.find((i) => i.actualReturnTime)?.actualReturnTime ?? null;
  const cancelled = Boolean(b.cancelledAt);

  return (
    <div className="container-page py-6 sm:py-8">
      <Breadcrumbs
        items={[
          { label: 'حسابي', to: paths.accountProfile },
          { label: 'حجوزاتي', to: paths.accountBookings },
          { label: b.code },
        ]}
      />

      <header className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-card border border-stone-line/70 bg-white p-5 shadow-soft sm:p-6">
        <div>
          <p className="text-caption text-ink-muted">رمز الحجز</p>
          <h1 className="ltr-nums text-[28px] font-extrabold leading-9 tracking-wide">{b.code}</h1>
          <p className="mt-1 text-caption font-normal text-ink-muted">
            أُنشئ {formatDate(b.createdAt)}
          </p>
        </div>
        <StatusBadge
          domain={STATUS_DOMAIN.BOOKING}
          value={b.status}
          className="px-4 py-1.5 text-body"
        />
      </header>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <CustomerCancelAction booking={b} />

          {cancelled ? (
            <section className="flex gap-3 rounded-card border border-status-danger/20 bg-status-dangerBg/60 p-5">
              <Ban aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-status-danger" />
              <div>
                <p className="font-bold">
                  {b.status === BOOKING_STATUS.NO_SHOW ? 'سُجّل عدم الحضور' : 'أُلغي الحجز'}
                </p>
                <p className="text-caption font-normal">
                  {b.cancelReason ? `السبب: ${CANCEL_REASON.label(b.cancelReason)} · ` : ''}
                  {formatDate(b.cancelledAt)}
                </p>
              </div>
            </section>
          ) : null}

          <Panel title="الإيجار" icon={CalendarDays}>
            <dl className="divide-y divide-stone-line/60">
              <Row label="نوع الإيجار">{RENTAL_TYPE.label(b.rentalType)}</Row>
              <Row label="المدة">{formatDuration(b.duration, b.rentalType)}</Row>
              {b.startTime ? (
                <>
                  <Row label="من">{formatDate(b.startTime, 'weekdayDateTime')}</Row>
                  <Row label="إلى">{formatDate(b.endTime, 'weekdayDateTime')}</Row>
                </>
              ) : (
                <Row label="البداية">يبدأ الوقت عند التسليم</Row>
              )}
              {handoverAt ? <Row label="التسليم الفعلي">{formatDate(handoverAt)}</Row> : null}
              {returnedAt ? <Row label="الإرجاع الفعلي">{formatDate(returnedAt)}</Row> : null}
            </dl>
          </Panel>

          <Panel
            title="التسليم والإرجاع"
            icon={b.deliveryMethod === DELIVERY_METHOD.DELIVERY ? Truck : Building2}
          >
            <dl className="divide-y divide-stone-line/60">
              <Row label="التسليم">{DELIVERY_METHOD.label(b.deliveryMethod)}</Row>
              <Row label="الإرجاع">{RETURN_METHOD.label(b.returnMethod)}</Row>
              {delivery ? (
                <Row label="العنوان">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="h-4 w-4 text-teal-700" />
                    {delivery.addressText}
                  </span>
                </Row>
              ) : (
                <Row label="المقر">{config.data?.hq.addressText ?? '—'}</Row>
              )}
              {delivery?.driverName ? (
                <Row label="السائق">
                  <span className="inline-flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <UserRound aria-hidden="true" className="h-4 w-4 text-teal-700" />
                      {delivery.driverName}
                    </span>
                    {delivery.driverPhone ? (
                      <a
                        href={telLink(delivery.driverPhone)}
                        className="inline-flex items-center gap-1 no-underline"
                      >
                        <Phone aria-hidden="true" className="h-4 w-4" />
                        <bdi className="ltr-nums">{delivery.driverPhone}</bdi>
                      </a>
                    ) : null}
                  </span>
                </Row>
              ) : null}
            </dl>
          </Panel>

          <Panel title="الأدوات" icon={Clock4}>
            <BookingItemsList items={b.items} packages={b.packages} />
          </Panel>

          {b.technicianRequest ? <TechnicianRequestCard request={b.technicianRequest} /> : null}
        </div>

        <aside className="lg:sticky lg:top-24">
          <PriceBreakdown
            title="تفاصيل السعر"
            sections={bookingSections(b)}
            total={{ label: 'إجمالي الإيجار', amount: b.rentalTotal }}
            className="shadow-soft"
          />
        </aside>
      </div>
    </div>
  );
}
