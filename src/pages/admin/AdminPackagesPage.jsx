import { useState } from 'react';
import { Layers, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import {
  useAdminPackages,
  useAllAdminTools,
  useDeletePackage,
  useSavePackage,
} from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatDuration } from '@/utils/formatDuration';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { MoneyInput } from '@/components/common/MoneyInput';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';

/**
 * Package form (P7.4, C11, C12): owners' tools cannot be picked, and the server's
 * PACKAGE_OWNER_TOOL is shown if it comes back anyway.
 */
function PackageDialog({ pkg, tools, onClose }) {
  const save = useSavePackage();
  const [name, setName] = useState(pkg?.name ?? '');
  const [description, setDescription] = useState(pkg?.description ?? '');
  const [hourlyPrice, setHourly] = useState(pkg?.hourlyPrice ?? null);
  const [dailyPrice, setDaily] = useState(pkg?.dailyPrice ?? null);
  const [toolIds, setToolIds] = useState((pkg?.toolIds ?? []).map(Number));
  const fields = save.error?.fields ?? {};
  const toggle = (id) =>
    setToolIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      {
        id: pkg?.id,
        body: {
          name: name.trim(),
          description: description.trim() || null,
          imageUrl: pkg?.imageUrl ?? null,
          hourlyPrice,
          dailyPrice,
          toolIds,
        },
      },
      {
        onSuccess: () => {
          toast.success(pkg ? 'حُفظت الباقة' : 'أُنشئت الباقة');
          onClose();
        },
      },
    );
  };

  return (
    <Modal open onClose={onClose} title={pkg ? `تعديل ${pkg.name}` : 'باقة جديدة'} size="lg">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Input
          label="اسم الباقة"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fields.name}
        />
        <Textarea
          label="الوصف"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput
            label="سعر الساعة"
            required
            value={hourlyPrice}
            onChange={setHourly}
            error={fields.hourlyPrice}
          />
          <MoneyInput
            label="سعر اليوم"
            required
            value={dailyPrice}
            onChange={setDaily}
            error={fields.dailyPrice}
          />
        </div>
        <fieldset>
          <legend className="mb-2 font-bold">أدوات الباقة</legend>
          <p className="mb-3 text-caption font-normal text-ink-muted">
            أدوات الشركة فقط (C12). الوديعة والحماية تُحسبان لكل أداة.
          </p>
          <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
            {tools.map((t) => {
              const owner = Boolean(t.ownerId);
              const id = Number(t.id);
              return (
                <label
                  key={t.id}
                  className={cn(
                    'flex items-center gap-3 rounded-control border p-3 transition',
                    owner
                      ? 'cursor-not-allowed border-stone-line bg-stone/60 text-ink-muted'
                      : 'cursor-pointer border-stone-line has-[:checked]:border-teal-700 has-[:checked]:bg-teal-50/60',
                  )}
                >
                  <input
                    type="checkbox"
                    disabled={owner}
                    checked={toolIds.includes(id)}
                    onChange={() => toggle(id)}
                    className="h-4 w-4 accent-teal-700"
                  />
                  <span className="flex-1 font-semibold">{t.name}</span>
                  {owner ? (
                    <span className="inline-flex items-center gap-1 text-caption">
                      <UserRound aria-hidden="true" className="h-3.5 w-3.5" />
                      أداة مالك
                    </span>
                  ) : null}
                </label>
              );
            })}
          </div>
          {fields.toolIds ? (
            <p role="alert" className="mt-2 text-caption text-status-danger">
              {fields.toolIds}
            </p>
          ) : null}
        </fieldset>
        {save.error &&
        (save.error.code === ERROR_CODE.PACKAGE_OWNER_TOOL || !Object.keys(fields).length) ? (
          <FormAlert>{save.error.message}</FormAlert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            تراجع
          </Button>
          <Button type="submit" variant="secondary" loading={save.isPending}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Packages (P7.4). */
export default function AdminPackagesPage() {
  const packages = useAdminPackages();
  const tools = useAllAdminTools();
  const remove = useDeletePackage();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const toolName = Object.fromEntries((tools.data?.items ?? []).map((t) => [String(t.id), t.name]));

  return (
    <div>
      <AdminPageHeader
        title="الباقات"
        subtitle="أدوات تُستأجر معاً بسعر واحد للباقة."
        actions={
          <Button
            onClick={() => setEditing({})}
            startIcon={<Plus aria-hidden="true" className="h-5 w-5" />}
          >
            باقة جديدة
          </Button>
        }
      />
      {packages.isPending ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-40 rounded-card" />
          <Skeleton className="h-40 rounded-card" />
        </div>
      ) : packages.isError ? (
        <ErrorState error={packages.error} onRetry={() => packages.refetch()} />
      ) : !packages.data.length ? (
        <EmptyState icon={<Layers className="h-9 w-9" />} title="لا باقات بعد" />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2">
          {packages.data.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 rounded-card border border-stone-line/70 bg-white p-5 shadow-soft"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-caption text-teal-700">
                    باقة · {formatDuration(p.toolIds.length, 'TOOL')}
                  </p>
                  <h2 className="text-heading">{p.name}</h2>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="quiet"
                    size="sm"
                    onClick={() => setEditing(p)}
                    startIcon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                  >
                    تعديل
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      remove.reset();
                      setDeleting(p);
                    }}
                    aria-label={`حذف ${p.name}`}
                    className="rounded-full p-2 text-status-danger hover:bg-status-dangerBg"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {p.description ? (
                <p className="text-caption font-normal text-ink-muted">{p.description}</p>
              ) : null}
              <ul className="flex flex-wrap gap-2">
                {p.toolIds.map((id) => (
                  <li
                    key={id}
                    className="rounded-full border border-stone-line bg-stone px-3 py-0.5 text-caption font-normal"
                  >
                    {toolName[String(id)] ?? `#${id}`}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex gap-6 border-t border-stone-line/70 pt-3">
                <PriceDisplay amount={p.dailyPrice} unit="/ اليوم" className="text-ink" />
                <PriceDisplay amount={p.hourlyPrice} unit="/ الساعة" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <PackageDialog
          key={editing.id ?? 'new'}
          pkg={editing.id ? editing : null}
          tools={tools.data?.items ?? []}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          open
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => {
                toast.success('حُذفت الباقة');
                setDeleting(null);
              },
            })
          }
          title={`حذف باقة ${deleting.name}؟`}
          description="لا يمكن التراجع. الباقة ذات الحجوزات لا تُحذف."
          confirmLabel="حذف"
          tone="danger"
          loading={remove.isPending}
          error={remove.error}
        />
      ) : null}
    </div>
  );
}
