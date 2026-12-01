import { useState } from 'react';
import { CheckCircle2, XCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { db } from '../db';
import { mockClock } from '../devState';
import { API } from '../handlers/respond';

const RACERS = [
  { phone: '0911111111', name: 'سامر' },
  { phone: '0922222222', name: 'هادي' },
];

function sessionFor(phone) {
  const user = db.find('users', (u) => u.phone === phone);
  const token = `race_${user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  db.insert('sessions', { token, userId: user.id, createdAt: mockClock.iso() });
  return token;
}

/** Tomorrow 10:00 Damascus (07:00Z) on the mock clock. */
function tomorrowTen() {
  const d = new Date(mockClock.nowMs() + 24 * 3_600_000);
  d.setUTCHours(7, 0, 0, 0);
  return d.toISOString();
}

/**
 * P4 acceptance 8 (C9): two customers submit the same tool for the same period at the
 * same moment. Both requests go through the real mock API; the atomic transaction lets
 * one through and answers the other with ITEM_UNAVAILABLE.
 */
export function ConcurrencyCard({ tools }) {
  const active = tools.filter((t) => t.isActive);
  const [toolId, setToolId] = useState(String(active[0]?.id ?? ''));
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);

  const race = async () => {
    setRunning(true);
    setResults(null);
    const body = JSON.stringify({
      items: [{ kind: 'TOOL', id: Number(toolId) }],
      rentalType: 'DAY',
      startTime: tomorrowTen(),
      duration: 1,
      deliveryMethod: 'PICKUP',
      returnMethod: 'SELF',
      protectionSelected: false,
      technicianRequested: false,
    });
    const settled = await Promise.all(
      RACERS.map(async (racer) => {
        const res = await fetch(`${API}/bookings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sessionFor(racer.phone)}`,
          },
          body,
        });
        const data = await res.json().catch(() => ({}));
        return { racer, ok: res.ok, status: res.status, data };
      }),
    );
    setResults(settled);
    setRunning(false);
  };

  return (
    <Card>
      <CardTitle className="flex items-center gap-2">
        <Zap aria-hidden="true" className="h-5 w-5 text-teal-700" />
        حجزان متزامنان (C9)
      </CardTitle>
      <p className="mt-1 text-caption font-normal text-ink-muted">
        سامر وهادي يرسلان الأداة نفسها لليوم نفسه (غداً 10:00) في اللحظة نفسها. الأداة ذات القطعة
        الواحدة تبيّن النتيجة بوضوح.
      </p>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="space-y-1">
          <span className="block text-caption">الأداة</span>
          <select
            value={toolId}
            onChange={(e) => setToolId(e.target.value)}
            className="min-h-10 rounded-control border border-stone-line bg-white px-3"
          >
            {active.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <Button variant="secondary" onClick={race} loading={running} loadingText="جارٍ الإرسال…">
          أرسل الطلبين معاً
        </Button>
      </div>
      {results ? (
        <ul className="mt-4 space-y-2">
          {results.map(({ racer, ok, status, data }) => (
            <li key={racer.phone} className="flex items-start gap-2 rounded-control bg-stone p-3">
              {ok ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-status-available"
                />
              ) : (
                <XCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-status-danger" />
              )}
              <span className="text-caption font-normal">
                <b>{racer.name}</b>:{' '}
                {ok
                  ? `نجح الحجز ${data.code}`
                  : `${status} ${data.code ?? ''} · ${data.message ?? ''}`}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

const TECHNICIANS = [
  { phone: '0944444444', name: 'خالد' },
  { phone: '0955555555', name: 'مازن' },
];

/**
 * P8 acceptance 2 (C1): two technicians accept the same open request at the same moment.
 * The atomic update lets one through; the other gets REQUEST_ALREADY_TAKEN.
 */
export function TechnicianRaceCard({ assignments, bookings }) {
  const nowMs = mockClock.nowMs();
  const open = assignments.filter((t) => {
    const b = bookings.find((x) => x.id === t.bookingId);
    return t.status === 'OPEN' && b?.status === 'CONFIRMED' && nowMs < Date.parse(b.startTime);
  });
  const [requestId, setRequestId] = useState('');
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const selected = requestId || String(open[0]?.id ?? '');

  const race = async () => {
    setRunning(true);
    setResults(null);
    const settled = await Promise.all(
      TECHNICIANS.map(async (tech) => {
        const res = await fetch(`${API}/technician/requests/${selected}/accept`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${sessionFor(tech.phone)}` },
        });
        const data = await res.json().catch(() => ({}));
        return { racer: tech, ok: res.ok, status: res.status, data };
      }),
    );
    setResults(settled);
    setRunning(false);
  };

  return (
    <Card>
      <CardTitle className="flex items-center gap-2">
        <Zap aria-hidden="true" className="h-5 w-5 text-teal-700" />
        قبول متزامن لطلب فني (C1)
      </CardTitle>
      <p className="mt-1 text-caption font-normal text-ink-muted">
        خالد ومازن يضغطان «قبول» على الطلب نفسه في اللحظة نفسها.
      </p>
      {open.length ? (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="space-y-1">
            <span className="block text-caption">الطلب المفتوح</span>
            <select
              value={selected}
              onChange={(e) => setRequestId(e.target.value)}
              className="min-h-10 rounded-control border border-stone-line bg-white px-3"
            >
              {open.map((t) => (
                <option key={t.id} value={t.id}>
                  {bookings.find((b) => b.id === t.bookingId)?.code}
                </option>
              ))}
            </select>
          </label>
          <Button variant="secondary" onClick={race} loading={running} loadingText="جارٍ الإرسال…">
            اقبلا معاً
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-caption text-ink-muted">
          لا طلبات مفتوحة الآن. احجز مع «أضف فنّياً» أو أعد ضبط البيانات.
        </p>
      )}
      {results ? (
        <ul className="mt-4 space-y-2">
          {results.map(({ racer, ok, status, data }) => (
            <li key={racer.phone} className="flex items-start gap-2 rounded-control bg-stone p-3">
              {ok ? (
                <CheckCircle2
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-status-available"
                />
              ) : (
                <XCircle aria-hidden="true" className="h-5 w-5 shrink-0 text-status-danger" />
              )}
              <span className="text-caption font-normal">
                <b>{racer.name}</b>:{' '}
                {ok ? 'قبل الطلب' : `${status} ${data.code ?? ''} · ${data.message ?? ''}`}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
