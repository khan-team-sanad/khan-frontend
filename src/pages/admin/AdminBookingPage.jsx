import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlarmClock,
  Ban,
  CalendarDays,
  ImageIcon,
  MapPin,
  Phone,
  Receipt,
  SearchX,
  Truck,
  UserRound,
} from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { BOOKING_ACTION, BOOKING_STATUS } from '@/constants/bookingStatus';
import { CANCEL_REASON } from '@/constants/cancelReason';
import { DELIVERY_METHOD } from '@/constants/deliveryMethod';
import { PAYMENT_TYPE } from '@/constants/paymentType';
import { RETURN_METHOD } from '@/constants/returnMethod';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import { useAdminBooking } from '@/hooks/queries/useAdmin';
import { formatDate } from '@/utils/formatDate';
import { telLink } from '@/utils/contactLinks';
import { bookingSections } from '@/utils/bookingBreakdown';
import { formatNumber } from '@/utils/formatPrice';
import { rentalScheduleText } from '@/utils/rentalSchedule';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { BookingActionsPanel } from '@/components/admin/BookingActionsPanel';
import { CancelBookingDialog, DriverDialog, NoShowDialog } from '@/components/admin/BookingDialogs';
import { HandoverPanel } from '@/components/admin/HandoverPanel';
import { ReturnPanel } from '@/components/admin/ReturnPanel';
import { PriceBreakdown } from '@/components/common/PriceBreakdown';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TechnicianRequestCard } from '@/components/booking/TechnicianRequestCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';

function Card({ title, icon: Icon, children, action }) {
  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-stone-line/70 bg-white p-4 shadow-soft sm:p-5">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex min-w-0 items-center gap-2 font-bold">
          <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-teal-700" />
          <span className="min-w-0">{title}</span>
        </h2>
        {action}
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Fact({ label, children }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="font-semibold">{children}</dd>
    </div>
  );
}

function Thumb({ url, label }) {
  if (!url) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="block shrink-0"
      title={label}
    >
      <img
        src={url}
        alt={label}
        className="h-14 w-16 rounded-control border border-stone-line object-cover"
      />
    </a>
  );
}

/**
 * Booking details for the admin (P6.3): everything about the booking, the actions allowed
 * from its state, and the handover/return flows inline.
 */
export default function AdminBookingPage() {
  const { id } = useParams();
  const query = useAdminBooking(id);
  const [flow, setFlow] = useState(null);
  const [dialog, setDialog] = useState(null);

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">جارٍ تحميل الحجز…</span>
        <Skeleton className="h-12 w-72" />
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-96 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </div>
    );
  }
  if (query.isError) {
    return query.error?.code === ERROR_CODE.NOT_FOUND ? (
      <EmptyState
        icon={<SearchX className="h-9 w-9" />}
        title="لم نجد هذا الحجز"
        action={
          <Button to={paths.adminBookings} variant="secondary">
            كل الحجوزات
          </Button>
        }
      />
    ) : (
      <ErrorState
        title="تعذّر تحميل الحجز"
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const b = query.data;
  const delivery = b.delivery;
  const onAction = (action) => {
    if (action === BOOKING_ACTION.HANDOVER || action === BOOKING_ACTION.RETURN) setFlow(action);
    else setDialog(action);
  };

  return (
    <div>
      <AdminPageHeader
        breadcrumbs={[{ label: 'الحجوزات', to: paths.adminBookings }, { label: b.code }]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            <span className="ltr-nums tracking-wide">{b.code}</span>
            <StatusBadge
              domain={STATUS_DOMAIN.BOOKING}
              value={b.status}
              className="px-3 py-1 text-body"
            />
          </span>
        }
        subtitle={`أُكّد ${formatDate(b.confirmedAt ?? b.createdAt)}`}
        actions={
          <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 rounded-card border border-stone-line/70 bg-white px-3 py-2 shadow-soft sm:w-auto sm:gap-3 sm:px-4">
            <UserRound aria-hidden="true" className="h-5 w-5 shrink-0 text-teal-700" />
            <span className="min-w-0 truncate font-bold">{b.customer.fullName ?? '—'}</span>
            {b.customer.phone ? (
              <a
                href={telLink(b.customer.phone)}
                className="inline-flex min-w-0 items-center gap-1 no-underline"
              >
                <Phone aria-hidden="true" className="h-4 w-4 shrink-0" />
                <bdi className="ltr-nums truncate">{b.customer.phone}</bdi>
              </a>
            ) : null}
            {b.noShowCount ? (
              <span className="rounded-full bg-status-dangerBg px-2.5 py-0.5 text-caption text-status-danger">
                لم يحضر {formatNumber(b.noShowCount)} مرة
              </span>
            ) : null}
          </div>
        }
      />

      {flow === BOOKING_ACTION.HANDOVER ? (
        <div className="mb-6">
          <HandoverPanel booking={b} onClose={() => setFlow(null)} />
        </div>
      ) : null}
      {flow === BOOKING_ACTION.RETURN ? (
        <div className="mb-6">
          <ReturnPanel booking={b} onClose={() => setFlow(null)} />
        </div>
      ) : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(260px,320px)]">
        <div className="order-2 min-w-0 space-y-6 xl:order-1">
          {b.isOverdue ? (
            <section className="flex gap-3 rounded-card border border-status-danger/20 bg-status-dangerBg/60 p-4">
              <AlarmClock aria-hidden="true" className="h-5 w-5 shrink-0 text-status-danger" />
              <p className="text-caption">
                <b>متأخر عن موعد الإرجاع</b> · انتهى {formatDate(b.endTime, 'weekdayDateTime')}.
                تُحسب الغرامة عند تسجيل الإرجاع.
              </p>
            </section>
          ) : null}
          {b.cancelledAt ? (
            <section className="flex gap-3 rounded-card border border-status-danger/20 bg-status-dangerBg/60 p-4">
              <Ban aria-hidden="true" className="h-5 w-5 shrink-0 text-status-danger" />
              <p className="text-caption">
                <b>{b.status === BOOKING_STATUS.NO_SHOW ? 'لم يحضر الزبون' : 'أُلغي الحجز'}</b>
                {b.cancelReason ? ` · ${CANCEL_REASON.label(b.cancelReason)}` : ''} ·{' '}
                {formatDate(b.cancelledAt)}
              </p>
            </section>
          ) : null}

          <Card title="الموعد والتسليم" icon={CalendarDays}>
            <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <Fact label="الإيجار">{rentalScheduleText(b)}</Fact>
              {b.startTime ? (
                <>
                  <Fact label="من">{formatDate(b.startTime, 'weekdayDateTime')}</Fact>
                  <Fact label="إلى">{formatDate(b.endTime, 'weekdayDateTime')}</Fact>
                </>
              ) : null}
              <Fact label="التسليم">{DELIVERY_METHOD.label(b.deliveryMethod)}</Fact>
              <Fact label="الإرجاع">{RETURN_METHOD.label(b.returnMethod)}</Fact>
              {typeof b.amountDueAtHandover === 'number' ? (
                <Fact label="نقداً عند التسليم">
                  <PriceDisplay amount={b.amountDueAtHandover} className="text-ink" />
                </Fact>
              ) : null}
            </dl>
            {delivery ? (
              <div className="mt-5 grid gap-4 rounded-control bg-stone/60 p-4 sm:grid-cols-2">
                <div className="flex gap-2">
                  <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  <div>
                    <p className="font-semibold">{delivery.addressText ?? '—'}</p>
                    {delivery.lat !== null && delivery.lng !== null ? (
                      <a
                        href={`https://www.google.com/maps?q=${delivery.lat},${delivery.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-caption"
                      >
                        فتح الموقع في الخرائط
                      </a>
                    ) : null}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Truck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                  {delivery.driverName ? (
                    <p className="font-semibold">
                      {delivery.driverName} ·{' '}
                      <a href={telLink(delivery.driverPhone)} className="no-underline">
                        <bdi className="ltr-nums">{delivery.driverPhone}</bdi>
                      </a>
                    </p>
                  ) : (
                    <p className="text-caption text-orange-700">لم يُحدَّد السائق بعد.</p>
                  )}
                </div>
              </div>
            ) : null}
          </Card>

          <Card title="الأدوات والفحص" icon={ImageIcon}>
            {/* Mobile: stacked cards. Desktop: table. */}
            <ul className="space-y-3 md:hidden" aria-label="الأدوات والفحص">
              {b.items.map((i) => (
                <li
                  key={i.id}
                  className="space-y-3 rounded-control border border-stone-line/70 bg-stone/40 p-3"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="min-w-0 font-bold">{i.toolName}</p>
                    <span className="ltr-nums text-caption text-ink-muted">
                      {i.unitCode ?? '—'}
                    </span>
                  </div>
                  <dl className="grid grid-cols-2 gap-3 text-caption">
                    <div>
                      <dt className="text-ink-muted">الوديعة</dt>
                      <dd>
                        <PriceDisplay amount={i.depositAmountAtBooking} size="sm" />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">الضرر</dt>
                      <dd>
                        {i.lost ? (
                          <span className="text-status-danger">مفقودة</span>
                        ) : i.damageLevel ? (
                          <StatusBadge domain={STATUS_DOMAIN.DAMAGE} value={i.damageLevel} />
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">غرامة</dt>
                      <dd>
                        {i.closed && i.lateFee !== null ? (
                          <PriceDisplay amount={i.lateFee} size="sm" />
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-ink-muted">مسترد</dt>
                      <dd>
                        {i.depositRefund !== null ? (
                          <PriceDisplay amount={i.depositRefund} size="sm" />
                        ) : (
                          '—'
                        )}
                      </dd>
                    </div>
                  </dl>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex items-start gap-2">
                      <Thumb url={i.handoverImageUrl} label={`صورة تسليم ${i.toolName}`} />
                      <div className="min-w-0 text-caption font-normal">
                        <p className="text-ink-muted">التسليم</p>
                        <p>{i.handoverAt ? formatDate(i.handoverAt) : '—'}</p>
                        {i.handoverNotes ? (
                          <p className="text-ink-muted">{i.handoverNotes}</p>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Thumb url={i.returnImageUrl} label={`صورة إرجاع ${i.toolName}`} />
                      <div className="min-w-0 text-caption font-normal">
                        <p className="text-ink-muted">الإرجاع</p>
                        <p>{i.actualReturnTime ? formatDate(i.actualReturnTime) : '—'}</p>
                        {i.returnNotes ? <p className="text-ink-muted">{i.returnNotes}</p> : null}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div
              className="hidden overflow-x-auto md:block"
              role="region"
              aria-label="جدول الأدوات والفحص"
              tabIndex={0}
            >
              <table className="w-full min-w-[640px] text-start">
                <thead className="text-caption text-ink-muted">
                  <tr className="border-b border-stone-line/70">
                    {[
                      'الأداة',
                      'القطعة',
                      'الوديعة',
                      'التسليم',
                      'الإرجاع',
                      'الضرر',
                      'غرامة',
                      'مسترد',
                    ].map((h) => (
                      <th key={h} scope="col" className="px-2 py-2 text-start font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-line/60">
                  {b.items.map((i) => (
                    <tr key={i.id} className="align-top">
                      <td className="px-2 py-3 font-semibold">{i.toolName}</td>
                      <td className="ltr-nums px-2 py-3 text-caption">{i.unitCode ?? '—'}</td>
                      <td className="px-2 py-3">
                        <PriceDisplay amount={i.depositAmountAtBooking} size="sm" />
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-start gap-2">
                          <Thumb url={i.handoverImageUrl} label={`صورة تسليم ${i.toolName}`} />
                          <div className="text-caption font-normal">
                            {i.handoverAt ? formatDate(i.handoverAt) : '—'}
                            {i.handoverNotes ? (
                              <p className="text-ink-muted">{i.handoverNotes}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex items-start gap-2">
                          <Thumb url={i.returnImageUrl} label={`صورة إرجاع ${i.toolName}`} />
                          <div className="text-caption font-normal">
                            {i.actualReturnTime ? formatDate(i.actualReturnTime) : '—'}
                            {i.returnNotes ? (
                              <p className="text-ink-muted">{i.returnNotes}</p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3">
                        {i.lost ? (
                          <span className="text-caption text-status-danger">مفقودة</span>
                        ) : i.damageLevel ? (
                          <StatusBadge domain={STATUS_DOMAIN.DAMAGE} value={i.damageLevel} />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-2 py-3">
                        {i.closed && i.lateFee !== null ? (
                          <PriceDisplay amount={i.lateFee} size="sm" />
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-2 py-3">
                        {i.depositRefund !== null ? (
                          <PriceDisplay amount={i.depositRefund} size="sm" />
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {b.payments.length ? (
            <Card title="الحركات النقدية" icon={Receipt}>
              <ul className="divide-y divide-stone-line/60">
                {b.payments.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="font-semibold">{PAYMENT_TYPE.label(p.type)}</span>
                    <span className="text-caption font-normal text-ink-muted">
                      {formatDate(p.createdAt)}
                    </span>
                    <PriceDisplay amount={p.amount} size="sm" className="font-bold text-ink" />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {b.technicianRequest ? (
            <div className="space-y-2">
              <TechnicianRequestCard request={b.technicianRequest} audience="admin" />
              <p className="px-1 text-caption font-normal text-ink-muted">
                لا تعيين يدوي: أول فنّي يقبل الطلب يأخذه (C1).
              </p>
            </div>
          ) : null}
        </div>

        <aside className="order-1 min-w-0 space-y-6 xl:order-2 xl:sticky xl:top-24">
          {/* Hidden while a flow is open: one primary (orange) action per screen (§4.2). */}
          {!flow ? <BookingActionsPanel booking={b} onAction={onAction} /> : null}
          <PriceBreakdown
            title="تفاصيل السعر"
            sections={bookingSections(b)}
            total={{ label: 'إجمالي الإيجار', amount: b.rentalTotal }}
            payable={
              typeof b.amountDueAtHandover === 'number'
                ? { label: 'نقداً عند التسليم', amount: b.amountDueAtHandover }
                : undefined
            }
            className="shadow-soft"
          />
        </aside>
      </div>

      <DriverDialog
        key={`driver-${dialog}`}
        booking={b}
        open={dialog === BOOKING_ACTION.SET_DRIVER}
        onClose={() => setDialog(null)}
      />
      <CancelBookingDialog
        key={`cancel-${dialog}`}
        booking={b}
        open={dialog === BOOKING_ACTION.CANCEL}
        onClose={() => setDialog(null)}
      />
      <NoShowDialog
        booking={b}
        open={dialog === BOOKING_ACTION.NO_SHOW}
        onClose={() => setDialog(null)}
      />
    </div>
  );
}
