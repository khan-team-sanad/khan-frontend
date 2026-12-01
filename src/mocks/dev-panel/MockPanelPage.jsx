import { useSyncExternalStore } from 'react';
import { Clock, Database, RotateCcw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { formatDate } from '@/utils/formatDate';
import { formatNumber } from '@/utils/formatPrice';
import { db } from '../db';
import { devState, mockClock } from '../devState';
import { UsersCard } from './UsersCard';
import { ConcurrencyCard, TechnicianRaceCard } from './ConcurrencyCard';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const TABLE_LABELS = {
  users: 'المستخدمون',
  tools: 'الأدوات (الموديلات)',
  toolUnits: 'القطع',
  packages: 'الباقات',
  bookings: 'الحجوزات',
  bookingItems: 'أسطر الحجز',
  technicianAssignments: 'طلبات الفني',
  payments: 'الدفعات',
  ownerEarnings: 'أرباح المالكين',
};

function useDevState() {
  return useSyncExternalStore(devState.subscribe, devState.get, devState.get);
}

/** Re-renders on any db write; returns the current tables. */
function useDbTables() {
  useSyncExternalStore(db.subscribe, db.version, db.version);
  return db.tables;
}

/**
 * Developer panel for the mock server (§7.12). Lives in src/mocks/ and is mounted by
 * main.jsx only in development, so src/ never imports mocks (R4).
 * Features added by later phases: change unit status (P6, P7), two concurrent submissions (P4, P8).
 */
export default function MockPanelPage() {
  const state = useDevState();
  const tables = useDbTables();
  const offset = state.clockOffsetMs;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-8">
      <header>
        <h1 className="text-display">لوحة الخادم الوهمي</h1>
        <p className="text-ink-muted">
          للتطوير فقط. كل الأرقام هنا بيانات اختبار وليست أسعار الشركة.
        </p>
      </header>

      <UsersCard users={tables.users} bookings={tables.bookings} />

      <ConcurrencyCard tools={tables.tools} />
      <TechnicianRaceCard assignments={tables.technicianAssignments} bookings={tables.bookings} />

      <Card>
        <CardTitle className="flex items-center gap-2">
          <Clock aria-hidden="true" className="h-5 w-5 text-teal-700" />
          الساعة الوهمية
        </CardTitle>
        <p className="mt-2">
          وقت الخادم الوهمي:{' '}
          <strong className="ltr-nums">{formatDate(mockClock.nowMs(), 'weekdayDateTime')}</strong>
        </p>
        <p className="text-caption text-ink-muted">
          الفرق عن الوقت الحقيقي:{' '}
          <span className="ltr-nums">{formatNumber(Math.round(offset / MINUTE))}</span> دقيقة
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="quiet" size="sm" onClick={() => mockClock.advance(15 * MINUTE)}>
            +15 دقيقة
          </Button>
          <Button variant="quiet" size="sm" onClick={() => mockClock.advance(HOUR)}>
            +ساعة
          </Button>
          <Button variant="quiet" size="sm" onClick={() => mockClock.advance(24 * HOUR)}>
            +يوم
          </Button>
          <Button variant="quiet" size="sm" onClick={() => mockClock.resetOffset()}>
            العودة للوقت الحقيقي
          </Button>
        </div>
      </Card>

      <Card>
        <CardTitle className="flex items-center gap-2">
          <WifiOff aria-hidden="true" className="h-5 w-5 text-teal-700" />
          الشبكة
        </CardTitle>
        <div className="mt-4 space-y-4">
          <Switch
            label="محاكاة فشل الشبكة"
            description="كل طلب إلى الخادم الوهمي يفشل كأن الإنترنت مقطوع"
            checked={state.networkFailure}
            onChange={(on) => devState.set({ networkFailure: on })}
          />
          <Switch
            label="زمن استجابة عشوائي"
            description="بين 150 و600 ملّي ثانية لكل طلب"
            checked={state.latency}
            onChange={(on) => devState.set({ latency: on })}
          />
        </div>
      </Card>

      <Card>
        <CardTitle className="flex items-center gap-2">
          <Database aria-hidden="true" className="h-5 w-5 text-teal-700" />
          البيانات
        </CardTitle>
        <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Object.entries(TABLE_LABELS).map(([key, label]) => (
            <div key={key} className="rounded-control bg-stone p-3">
              <dt className="text-caption text-ink-muted">{label}</dt>
              <dd className="text-heading ltr-nums">{formatNumber(tables[key]?.length ?? 0)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4">
          <Button
            variant="secondary"
            startIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            onClick={() => {
              db.reset();
              devState.reset();
            }}
          >
            إعادة ضبط البيانات
          </Button>
        </div>
      </Card>
    </div>
  );
}
