import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Ban,
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  MapPin,
  PackageCheck,
  Phone,
  SearchX,
  Undo2,
  UserRound,
  Wrench,
} from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { CANCEL_REASON } from '@/constants/cancelReason';
import { RENTAL_TYPE } from '@/constants/rentalType';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useBooking } from '@/hooks/queries/useBookings';
import { formatDate } from '@/utils/formatDate';
import { formatDuration } from '@/utils/formatDuration';
import { telLink } from '@/utils/contactLinks';
import { bookingSections } from '@/utils/bookingBreakdown';
import { cn } from '@/utils/cn';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BookingItemsList } from '@/components/booking/BookingItemsList';
import { CustomerCancelAction } from '@/components/booking/CustomerCancelAction';
import { TechnicianRequestCard } from '@/components/booking/TechnicianRequestCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { LOGO_MARK_PATHS, LOGO_MARK_VIEWBOX } from '@/components/layout/logoPaths';

const card = 'rounded-card border border-stone-line/70 bg-white shadow-soft';

/** Breadcrumb and «العودة لحجوزاتي», above the dark header. */
function TopBar({ code }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="مسار التنقل" className="text-caption font-normal text-ink-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link to={paths.accountProfile} className="text-ink-muted">
              حسابي
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronLeft className="h-3.5 w-3.5" />
          </li>
          <li>
            <Link to={paths.accountBookings} className="text-ink-muted">
              حجوزاتي
            </Link>
          </li>
          {code ? (
            <>
              <li aria-hidden="true">
                <ChevronLeft className="h-3.5 w-3.5" />
              </li>
              <li aria-current="page" className="ltr-nums text-ink">
                {code}
              </li>
            </>
          ) : null}
        </ol>
      </nav>
      <Button
        to={paths.accountBookings}
        variant="quiet"
        size="sm"
        startIcon={<ArrowRight aria-hidden="true" className="h-4 w-4" />}
      >
        العودة لحجوزاتي
      </Button>
    </div>
  );
}

/**
 * The booking's milestones, from the times stored on it only (the full history is
 * deferred, §2.4): confirmed, handed over, then the return (due, done) or the cancellation.
 */
function milestones(b) {
  const handoverAt = b.items.find((i) => i.handoverAt)?.handoverAt ?? null;
  const returnedAt = b.items.find((i) => i.actualReturnTime)?.actualReturnTime ?? null;
  const steps = [
    { key: 'confirmed', icon: Check, title: 'تم التأكيد', at: b.confirmedAt, done: true },
  ];
  if (b.cancelledAt) {
    steps.push({
      key: 'cancelled',
      icon: Ban,
      title: b.status === BOOKING_STATUS.NO_SHOW ? 'لم يحضر' : 'أُلغي',
      at: b.cancelledAt,
      done: true,
      danger: true,
    });
    return steps;
  }
  steps.push({
    key: 'handover',
    icon: PackageCheck,
    title: handoverAt ? 'التسليم الفعلي' : 'التسليم',
    at: handoverAt,
    pending: 'بانتظار التسليم',
    done: Boolean(handoverAt),
  });
  steps.push(
    returnedAt
      ? { key: 'return', icon: Undo2, title: 'أُعيدت', at: returnedAt, done: true }
      : {
          key: 'return',
          icon: CalendarCheck,
          title: 'موعد الإرجاع',
          at: b.endTime,
          pending: 'يُحدَّد عند التسليم',
          done: false,
        },
  );
  return steps;
}

/** Figma «تفاصيل الحجز»: the dark header with the code, the status and the milestones. */
function Header({ b }) {
  return (
    <section
      aria-label="ملخص الحجز"
      className="relative overflow-hidden rounded-card bg-ink px-5 pb-5 pt-6 text-white shadow-lift sm:px-8"
    >
      <svg
        aria-hidden="true"
        viewBox={LOGO_MARK_VIEWBOX}
        fill="currentColor"
        className="pointer-events-none absolute -bottom-8 end-4 h-32 w-auto text-white/[0.06]"
      >
        {LOGO_MARK_PATHS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </svg>
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-caption text-white/60">رمز الحجز</p>
          <h1 className="ltr-nums text-start text-[28px] font-extrabold leading-9 tracking-wide">
            {b.code}
          </h1>
          <p className="mt-1 text-caption font-normal text-white/60">
            أُنشئ {formatDate(b.createdAt)}
          </p>
        </div>
        <StatusBadge
          domain={STATUS_DOMAIN.BOOKING}
          value={b.status}
          className="px-4 py-1.5 text-body"
        />
      </div>
      <ol className="relative mt-5 grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-3">
        {milestones(b).map((s) => (
          <li key={s.key} className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                s.danger
                  ? 'bg-status-danger text-white'
                  : s.done
                    ? 'bg-teal-700 text-white'
                    : 'border border-white/25 text-white/60',
              )}
            >
              <s.icon className="h-4 w-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-caption font-bold">{s.title}</span>
              <span className="block text-caption font-normal text-white/60">
                {s.at ? formatDate(s.at, 'weekdayDateTime') : s.pending}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Field({ label, children, className }) {
  return (
    <div className={className}>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-bold">{children}</dd>
    </div>
  );
}

function SectionTitle({ icon: Icon, id, children, aside }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 id={id} className="flex items-center gap-2 font-bold">
        <Icon aria-hidden="true" className="h-5 w-5 text-teal-700" />
        {children}
      </h2>
      {aside}
    </div>
  );
}

/** «الموعد والتسليم»: rental type and length, fulfilment, window, place, driver (OQ-12). */
function ScheduleSection({ b }) {
  const delivery = b.delivery;
  return (
    <section aria-labelledby="schedule-title" className="p-5 sm:p-6">
      <SectionTitle icon={CalendarDays} id="schedule-title">
        الموعد والتسليم
      </SectionTitle>
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        <Field label="نوع الإيجار">
          {RENTAL_TYPE.label(b.rentalType)} · {formatDuration(b.duration, b.rentalType)}
        </Field>
        <Field label="التسليم والإرجاع">
          {DELIVERY_METHOD.label(b.deliveryMethod)} · {RETURN_METHOD.label(b.returnMethod)}
        </Field>
        {b.startTime ? (
          <>
            <Field label="من">{formatDate(b.startTime, 'weekdayDateTime')}</Field>
            <Field label="إلى">{formatDate(b.endTime, 'weekdayDateTime')}</Field>
          </>
        ) : (
          <Field label="البداية" className="sm:col-span-2">
            يبدأ الوقت عند الاستلام
          </Field>
        )}
        <Field label={delivery ? 'العنوان' : 'المكان'} className="sm:col-span-2">
          {delivery ? (
            <span className="inline-flex items-start gap-1.5">
              <MapPin aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-teal-700" />
              {delivery.addressText}
            </span>
          ) : (
            'من مقر الشركة'
          )}
        </Field>
        {delivery?.driverName ? (
          <Field label="السائق" className="sm:col-span-2">
            <span className="inline-flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <UserRound aria-hidden="true" className="h-4 w-4 text-teal-700" />
                {delivery.driverName}
              </span>
              {delivery.driverPhone ? (
                <a
                  href={telLink(delivery.driverPhone)}
                  className="inline-flex items-center gap-1 font-semibold no-underline"
                >
                  <Phone aria-hidden="true" className="h-4 w-4" />
                  <bdi className="ltr-nums">{delivery.driverPhone}</bdi>
                </a>
              ) : null}
            </span>
          </Field>
        ) : null}
      </dl>
    </section>
  );
}

/**
 * «تفاصيل السعر»: each line as the server priced it, the deposits apart in a grey box,
 * then the amount to pay. No sum here (R3): the total is the server's. The customer detail
 * has no amount due at handover yet, so the rent total stands in, labelled as such.
 */
function PriceCard({ b }) {
  const sections = bookingSections(b);
  const deposits = sections.find((s) => s.id === 'deposits');
  const others = sections.filter((s) => s.id !== 'deposits');
  const fee = b.technicianRequest?.technicianFee;
  const due = typeof b.amountDueAtHandover === 'number';
  return (
    <section aria-labelledby="price-title" className={cn(card, 'p-5 sm:p-6')}>
      <h2 id="price-title" className="mb-4 text-lg font-bold">
        تفاصيل السعر
      </h2>
      <dl className="space-y-3">
        {others.flatMap((s) =>
          s.lines.map((l) => (
            <div key={l.id} className="flex items-end justify-between gap-3">
              <dt className="min-w-0">
                <span className="block text-[11px] text-ink-muted">{s.title}</span>
                <span className="block text-caption">{l.label}</span>
              </dt>
              <dd>
                <PriceDisplay amount={l.amount} size="sm" className="font-bold text-ink" />
              </dd>
            </div>
          )),
        )}
        {typeof fee === 'number' && fee > 0 ? (
          <div className="flex items-end justify-between gap-3">
            <dt>
              <span className="block text-[11px] text-ink-muted">الخدمات</span>
              <span className="block text-caption">أجر الفني</span>
            </dt>
            <dd>
              <PriceDisplay amount={fee} size="sm" className="font-bold text-ink" />
            </dd>
          </div>
        ) : null}
      </dl>
      {deposits ? (
        <div className="mt-4 space-y-2 rounded-control bg-stone px-4 py-3">
          <p className="text-caption font-bold">{deposits.title}</p>
          <dl className="space-y-1">
            {deposits.lines.map((l) => (
              <div key={l.id} className="flex items-baseline justify-between gap-3">
                <dt className="text-caption font-normal text-ink-muted">{l.label}</dt>
                <dd>
                  <PriceDisplay amount={l.amount} size="sm" className="font-bold text-ink" />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
      <div className="mt-4 flex items-end justify-between gap-3 border-t border-stone-line/70 pt-4">
        <div>
          <p className="font-bold">{due ? 'المبلغ المطلوب نقداً عند التسليم' : 'إجمالي الإيجار'}</p>
          {due ? (
            <p className="text-caption font-normal text-ink-muted">مقرّباً لأقرب 5 ليرات</p>
          ) : null}
        </div>
        <PriceDisplay
          amount={due ? b.amountDueAtHandover : b.rentalTotal}
          size="lg"
          className="font-extrabold text-teal-700"
        />
      </div>
    </section>
  );
}

/**
 * Booking details for its customer (P5.2), Figma «تفاصيل الحجز» (2026-12-05): the dark
 * header with the milestones, then one card with the schedule, the tools and the technician
 * request, and the price card beside it. Cancelling (C39) and the cancellation notice stay
 * under the header. No «extend» anywhere (C37).
 */
export default function BookingDetailsPage() {
  const { id } = useParams();
  const query = useBooking(id);

  if (query.isPending) {
    return (
      <div className="bg-stone">
        <div
          className="container-page max-w-[1200px] space-y-6 py-8"
          role="status"
          aria-busy="true"
        >
          <span className="sr-only">جارٍ تحميل الحجز…</span>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-44 w-full rounded-card" />
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Skeleton className="h-96 rounded-card" />
            <Skeleton className="h-72 rounded-card" />
          </div>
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
  const handedOver = b.items.some((i) => i.handoverAt);

  return (
    <div className="bg-stone">
      <div className="container-page max-w-[1200px] space-y-6 py-8">
        <TopBar code={b.code} />
        <Header b={b} />

        <CustomerCancelAction booking={b} />
        {b.cancelledAt ? (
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

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className={cn(card, 'divide-y divide-stone-line/70')}>
            <ScheduleSection b={b} />
            <section aria-labelledby="tools-title" className="p-5 sm:p-6">
              <SectionTitle
                icon={Wrench}
                id="tools-title"
                aside={
                  handedOver ? (
                    <span className="rounded-full bg-status-availableBg px-2.5 py-0.5 text-caption text-status-available">
                      سُلّمت
                    </span>
                  ) : null
                }
              >
                الأدوات
              </SectionTitle>
              <BookingItemsList items={b.items} packages={b.packages} />
            </section>
            {b.technicianRequest ? (
              <div className="p-5 sm:p-6">
                <TechnicianRequestCard request={b.technicianRequest} embedded />
              </div>
            ) : null}
          </div>

          <aside className="lg:sticky lg:top-24">
            <PriceCard b={b} />
          </aside>
        </div>
      </div>
    </div>
  );
}
