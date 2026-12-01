import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HandCoins, Wallet } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { EARNING_STATUS } from '@/constants/earningStatus';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { useAdminUsers, useEarnings, usePayoutEarnings } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { formatNumber, formatPrice } from '@/utils/formatPrice';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, FilterBar, filterControl } from '@/components/admin/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';

/**
 * Owner earnings (P7.7, C59, C60, C62): filter by owner and status, select PENDING rows of
 * one owner, and pay them out in one atomic step. The payout amount is the server's: the
 * screen never adds up earnings (R3); the result names the paid amount.
 */
export default function AdminEarningsPage() {
  const [params, setParams] = useSearchParams();
  const ownerId = params.get('ownerId') ?? '';
  const status = params.get('status') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useEarnings({ ownerId, status, page });
  const owners = useAdminUsers({ role: ROLES.OWNER, pageSize: 100 });
  const payout = usePayoutEarnings();
  const [selected, setSelected] = useState([]);
  const [confirming, setConfirming] = useState(false);

  const rows = query.data?.items ?? [];
  const selectedRows = rows.filter((r) => selected.includes(r.id));
  const selectedOwner = selectedRows[0]?.ownerId;
  const toggle = (row) =>
    setSelected((s) => (s.includes(row.id) ? s.filter((x) => x !== row.id) : [...s, row.id]));
  const set = (key, value) => {
    setSelected([]);
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      next.delete('page');
      return next;
    });
  };

  return (
    <div>
      <AdminPageHeader
        title="أرباح المالكين"
        subtitle="الربح يُستحق عند تسليم الأداة، بنسبة المالك من إيجار السطر."
      />
      <FilterBar>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">المالك</span>
          <select
            value={ownerId}
            onChange={(e) => set('ownerId', e.target.value)}
            className={filterControl}
          >
            <option value="">كل المالكين</option>
            {(owners.data?.items ?? []).map((o) => (
              <option key={o.id} value={o.id}>
                {o.fullName ?? o.phone}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">الحالة</span>
          <select
            value={status}
            onChange={(e) => set('status', e.target.value)}
            className={filterControl}
          >
            <option value="">الكل</option>
            {EARNING_STATUS.values.map((s) => (
              <option key={s} value={s}>
                {EARNING_STATUS.label(s)}
              </option>
            ))}
          </select>
        </label>
      </FilterBar>

      {selected.length ? (
        <div className="sticky top-20 z-10 mb-4 flex flex-wrap items-center justify-between gap-3 rounded-card border border-teal-700/30 bg-teal-50 p-4 shadow-soft">
          <span className="font-bold">
            محدد: {formatNumber(selected.length)} {selected.length === 1 ? 'ربح' : 'أرباح'} ·{' '}
            {selectedRows[0]?.ownerName}
          </span>
          <Button
            variant="secondary"
            onClick={() => {
              payout.reset();
              setConfirming(true);
            }}
            disabled={payout.isPending}
            startIcon={<HandCoins aria-hidden="true" className="h-4 w-4" />}
          >
            صرف المحدد
          </Button>
        </div>
      ) : null}

      <DataTable
        query={query}
        rows={rows}
        caption="أرباح المالكين"
        empty={{ icon: <Wallet className="h-9 w-9" />, title: 'لا أرباح مطابقة' }}
        columns={[
          {
            key: 'pick',
            header: <span className="sr-only">تحديد</span>,
            className: 'w-10',
            cell: (r) =>
              r.status === EARNING_STATUS.PENDING ? (
                <input
                  type="checkbox"
                  aria-label={`تحديد ربح ${r.bookingCode}`}
                  checked={selected.includes(r.id)}
                  disabled={Boolean(selectedOwner) && selectedOwner !== r.ownerId}
                  onChange={() => toggle(r)}
                  className="h-4 w-4 accent-teal-700"
                />
              ) : null,
          },
          {
            key: 'owner',
            header: 'المالك',
            cell: (r) => <span className="font-semibold">{r.ownerName ?? '—'}</span>,
          },
          {
            key: 'tool',
            header: 'الأداة والقطعة',
            cell: (r) => (
              <span className="text-caption">
                {r.toolName} · <bdi className="ltr-nums">{r.unitCode}</bdi>
              </span>
            ),
          },
          {
            key: 'booking',
            header: 'الحجز',
            cell: (r) => <span className="ltr-nums text-caption">{r.bookingCode}</span>,
          },
          {
            key: 'rate',
            header: 'النسبة',
            cell: (r) => (
              <span className="ltr-nums text-caption">{r.commissionRateAtBooking}%</span>
            ),
          },
          {
            key: 'amount',
            header: 'المبلغ',
            cell: (r) => (
              <PriceDisplay amount={r.amount} size="sm" className="font-bold text-ink" />
            ),
          },
          {
            key: 'status',
            header: 'الحالة',
            cell: (r) => <StatusBadge domain={STATUS_DOMAIN.EARNING} value={r.status} />,
          },
          {
            key: 'date',
            header: 'التاريخ',
            cell: (r) => (
              <span className="text-caption font-normal">
                {formatDate(r.paidAt ?? r.createdAt, 'dateShort')}
              </span>
            ),
          },
        ]}
      />
      {query.data ? (
        <Pagination
          page={page}
          pageCount={query.data.pageCount}
          onChange={(p) =>
            setParams((prev) => {
              const n = new URLSearchParams(prev);
              if (p > 1) n.set('page', String(p));
              else n.delete('page');
              return n;
            })
          }
          className="pt-6"
        />
      ) : null}

      {confirming ? (
        <ConfirmDialog
          open
          onClose={() => setConfirming(false)}
          onConfirm={() =>
            payout.mutate(selected, {
              onSuccess: (r) => {
                toast.success(
                  'سُجّل الصرف',
                  `${formatNumber(r.paidCount)} أرباح · ${formatPrice(r.payment.amount)}`,
                );
                setSelected([]);
                setConfirming(false);
              },
            })
          }
          title="صرف الأرباح المحددة؟"
          description={`تتحول ${formatNumber(selected.length)} أرباح لـ ${selectedRows[0]?.ownerName ?? ''} إلى «مدفوع»، وتُسجَّل حركة «صرف للمالك» بالمبلغ الذي يحسبه الخادم.`}
          confirmLabel="سلّمت المبلغ للمالك"
          loading={payout.isPending}
          error={payout.error}
        />
      ) : null}
    </div>
  );
}
