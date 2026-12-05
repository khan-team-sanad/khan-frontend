import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ClipboardList, Plus, Search, Trash2 } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import {
  useAdminCategories,
  useAdminTools,
  useDeleteTool,
  useSaveTool,
} from '@/hooks/queries/useAdminManage';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { toast } from '@/store/uiStore';
import { FormAlert } from '@/components/common/FormAlert';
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
  const [deleting, setDeleting] = useState(null);
  const save = useSaveTool(null);
  const remove = useDeleteTool();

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
              <span className="text-caption font-normal">
                {t.categoryName ?? names[String(t.categoryId)] ?? '—'}
              </span>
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
            key: 'active',
            header: 'الحالة',
            cell: (t) =>
              t.isActive ? (
                <Badge tone="available">مفعّلة</Badge>
              ) : (
                <Badge tone="neutral">غير مفعّلة</Badge>
              ),
          },
          {
            key: 'actions',
            header: '',
            cell: (t) => (
              <button
                type="button"
                aria-label={`حذف ${t.name}`}
                className="rounded p-1.5 text-status-danger hover:bg-status-dangerBg"
                onClick={() => setDeleting(t)}
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" />
              </button>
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
          isNew
          submitLabel="إنشاء الأداة"
          saving={save.isPending}
          error={save.error}
          onCancel={() => setCreating(false)}
          onSubmit={(body) =>
            save.mutate(body, {
              onSuccess: (tool) => {
                toast.success('أُنشئت الأداة', 'أضف صوراً أخرى وفيديو الاستخدام الآمن إن أردت.');
                setCreating(false);
                navigate(paths.adminTool(tool.id));
              },
            })
          }
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        onClose={() => {
          if (remove.isPending) return;
          remove.reset();
          setDeleting(null);
        }}
        title="حذف الأداة؟"
        description={
          deleting
            ? `ستُحذف «${deleting.name}» وقطعها وصورها نهائياً. إن وُجدت حجوزات سابقة لن يُسمح بالحذف.`
            : undefined
        }
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="quiet"
              disabled={remove.isPending}
              onClick={() => {
                remove.reset();
                setDeleting(null);
              }}
            >
              إلغاء
            </Button>
            <Button
              variant="quiet"
              loading={remove.isPending}
              loadingText="جارٍ الحذف…"
              className="border-status-danger bg-status-danger text-white hover:border-status-danger hover:bg-status-danger hover:brightness-95"
              startIcon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
              onClick={() => {
                if (!deleting) return;
                remove.mutate(deleting.id, {
                  onSuccess: () => {
                    toast.success('حُذفت الأداة');
                    setDeleting(null);
                  },
                });
              }}
            >
              حذف نهائي
            </Button>
          </div>
        }
      >
        {/* R10: the server's refusal shows in the dialog, where the action was taken. */}
        {remove.error ? <FormAlert>{remove.error.message}</FormAlert> : null}
      </Modal>
    </div>
  );
}
