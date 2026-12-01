import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ClipboardList, Plus, Search, UserRound } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { useAdminCategories, useAdminTools, useSaveTool } from '@/hooks/queries/useAdminManage';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { toast } from '@/store/uiStore';
import { formatNumber } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, FilterBar, filterControl } from '@/components/admin/DataTable';
import { ToolForm } from '@/components/admin/ToolForm';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';

/** Tool models (P7.1): search, category and activation filters, and «أداة جديدة». */
export default function AdminToolsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const categoryId = params.get('categoryId') ?? '';
  const isActive = params.get('isActive') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const debouncedQ = useDebounce(q, 300);
  const query = useAdminTools({ q: debouncedQ, categoryId, isActive, page });
  const categories = useAdminCategories();
  const names = Object.fromEntries((categories.data ?? []).map((c) => [String(c.id), c.name]));
  const [creating, setCreating] = useState(false);
  const save = useSaveTool(null);

  const set = (key, value, replace = false) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('page');
        return next;
      },
      { replace },
    );

  return (
    <div>
      <AdminPageHeader
        title="الأدوات والقطع"
        subtitle={query.data ? `${formatNumber(query.data.total)} موديلاً` : ' '}
        actions={
          <Button
            onClick={() => {
              save.reset();
              setCreating(true);
            }}
            startIcon={<Plus aria-hidden="true" className="h-5 w-5" />}
          >
            أداة جديدة
          </Button>
        }
      />
      <FilterBar>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">بحث بالاسم</span>
          <span className="relative block">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              value={q}
              onChange={(e) => set('q', e.target.value, true)}
              className={cn(filterControl, 'w-56 ps-9')}
            />
          </span>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">القسم</span>
          <select
            value={categoryId}
            onChange={(e) => set('categoryId', e.target.value)}
            className={filterControl}
          >
            <option value="">كل الأقسام</option>
            {(categories.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block text-caption text-ink-muted">التفعيل</span>
          <select
            value={isActive}
            onChange={(e) => set('isActive', e.target.value)}
            className={filterControl}
          >
            <option value="">الكل</option>
            <option value="true">مفعّلة</option>
            <option value="false">غير مفعّلة</option>
          </select>
        </label>
      </FilterBar>

      <DataTable
        query={query}
        rows={query.data?.items}
        caption="الأدوات"
        empty={{ icon: <ClipboardList className="h-9 w-9" />, title: 'لا أدوات مطابقة' }}
        columns={[
          {
            key: 'name',
            header: 'الأداة',
            cell: (t) => (
              <Link to={paths.adminTool(t.id)} className="font-bold text-ink hover:text-teal-700">
                {t.name}
              </Link>
            ),
          },
          {
            key: 'cat',
            header: 'القسم',
            cell: (t) => (
              <span className="text-caption font-normal">{names[String(t.categoryId)] ?? '—'}</span>
            ),
          },
          {
            key: 'day',
            header: 'اليوم',
            cell: (t) => <PriceDisplay amount={t.dailyPrice} size="sm" className="text-ink" />,
          },
          {
            key: 'hour',
            header: 'الساعة',
            cell: (t) => <PriceDisplay amount={t.hourlyPrice} size="sm" />,
          },
          {
            key: 'dep',
            header: 'الوديعة',
            cell: (t) => <PriceDisplay amount={t.depositAmount} size="sm" />,
          },
          {
            key: 'units',
            header: 'القطع',
            cell: (t) => (
              <span className="ltr-nums font-semibold">{formatNumber(t.unitCount)}</span>
            ),
          },
          {
            key: 'owner',
            header: 'الملكية',
            cell: (t) =>
              t.ownerId ? (
                <Badge tone="rented" icon={<UserRound className="h-3.5 w-3.5" />}>
                  أداة مالك
                </Badge>
              ) : (
                <span className="text-caption text-ink-muted">الشركة</span>
              ),
          },
          {
            key: 'active',
            header: 'الحالة',
            cell: (t) =>
              t.isActive ? (
                <Badge tone="available">مفعّلة</Badge>
              ) : (
                <Badge tone="neutral">غير مفعّلة</Badge>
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
              const next = new URLSearchParams(prev);
              if (p > 1) next.set('page', String(p));
              else next.delete('page');
              return next;
            })
          }
          className="pt-6"
        />
      ) : null}

      <Modal open={creating} onClose={() => setCreating(false)} title="أداة جديدة" size="xl">
        <ToolForm
          submitLabel="إنشاء الأداة"
          saving={save.isPending}
          error={save.error}
          onCancel={() => setCreating(false)}
          onSubmit={(body) =>
            save.mutate(body, {
              onSuccess: (tool) => {
                toast.success('أُنشئت الأداة', 'أضف صورها وقطعها الآن.');
                setCreating(false);
                navigate(paths.adminTool(tool.id));
              },
            })
          }
        />
      </Modal>
    </div>
  );
}
