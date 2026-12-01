import { Phone, Wrench } from 'lucide-react';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { TECHNICIAN_REQUEST_STATUS } from '@/constants/technicianRequestStatus';
import { telLink } from '@/utils/contactLinks';
import { StatusBadge } from '@/components/common/StatusBadge';

const TEXT = {
  [TECHNICIAN_REQUEST_STATUS.OPEN]: 'أُرسل طلبك إلى الفنيين، وننتظر أول فنّي يقبله.',
  [TECHNICIAN_REQUEST_STATUS.ACCEPTED]: 'قبل فنّي طلبك، وسيتواصل معك قبل الموعد.',
  [TECHNICIAN_REQUEST_STATUS.COMPLETED]: 'نفّذ الفني الزيارة.',
  [TECHNICIAN_REQUEST_STATUS.CANCELLED]: 'أُلغي الطلب مع إلغاء الحجز.',
};

const ADMIN_TEXT = {
  [TECHNICIAN_REQUEST_STATUS.OPEN]: 'بانتظار أول فنّي يقبل الطلب.',
  [TECHNICIAN_REQUEST_STATUS.ACCEPTED]: 'قبله فنّي، وسيتواصل مع الزبون.',
  [TECHNICIAN_REQUEST_STATUS.COMPLETED]: 'نفّذ الفني الزيارة.',
  [TECHNICIAN_REQUEST_STATUS.CANCELLED]: 'أُلغي مع إلغاء الحجز (C42).',
  [TECHNICIAN_REQUEST_STATUS.UNFULFILLED]: 'لم يقبله أي فنّي قبل بداية الحجز (C17).',
};

/**
 * The technician request of a booking, as the customer sees it (C1, C42, OQ-25): its
 * state, and after acceptance the technician's name and number if the server sends them.
 * @param {{ request: { status: string, technicianName?: string | null, technicianPhone?: string | null }, audience?: 'customer' | 'admin' }} props
 */
export function TechnicianRequestCard({ request, audience = 'customer' }) {
  const texts = audience === 'admin' ? ADMIN_TEXT : TEXT;
  return (
    <section
      aria-labelledby="tech-request"
      className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="tech-request" className="flex items-center gap-2 font-bold">
          <Wrench aria-hidden="true" className="h-5 w-5 text-teal-700" />
          طلب الفني
        </h2>
        <StatusBadge domain={STATUS_DOMAIN.TECH_REQUEST} value={request.status} />
      </div>
      <p className="mt-2 text-caption font-normal text-ink-muted">{texts[request.status] ?? ''}</p>
      {request.technicianName ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-control bg-stone p-3">
          <span className="font-bold">{request.technicianName}</span>
          {request.technicianPhone ? (
            <a
              href={telLink(request.technicianPhone)}
              className="inline-flex items-center gap-1.5 font-semibold no-underline"
            >
              <Phone aria-hidden="true" className="h-4 w-4" />
              <bdi className="ltr-nums">{request.technicianPhone}</bdi>
            </a>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
