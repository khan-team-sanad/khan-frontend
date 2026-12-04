import { useState } from 'react';
import { Eye, EyeOff, Layers, Pencil, Plus, UserRound } from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import {
  useAdminPackages,
  useAllAdminTools,
  useSavePackage,
  useTogglePackage,
} from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatDuration } from '@/utils/formatDuration';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { MoneyInput } from '@/components/common/MoneyInput';
import { PriceDisplay } from '@/components/common/PriceDisplay';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';

/**
 * Package form (P7.4, C11, C12) on the backend's contract: name, description, prices, an
 * optional image, and the tools. The backend books packages on company units only, and
 * edits a package's tools one by one (the service sends the differences).
 */
function PackageDialog({ pkg, tools, onClose }) {
  const save = useSavePackage();
  const [name, setName] = useState(pkg?.name ?? '');
  const [description, setDescription] = useState(pkg?.description ?? '');
  const [hourlyPrice, setHourly] = useState(pkg?.hourlyPrice ?? null);
  const [dailyPrice, setDaily] = useState(pkg?.dailyPrice ?? null);
  // Chosen tools and how many copies of each (the backend's 'quantity', default 1).
  const initialTools = (pkg?.tools ?? []).map((t) => ({
    toolId: Number(t.id),
    quantity: t.quantity ?? 1,
  }));
  const [chosen, setChosen] = useState(
    () => new Map(initialTools.map((t) => [t.toolId, t.quantity])),
  );
  const [image, setImage] = useState(null);
  const fields = save.error?.fields ?? {};
  const toggle = (id) =>
    setChosen((m) => {
      const next = new Map(m);
      if (next.has(id)) next.delete(id);
      else next.set(id, 1);
      return next;
    });
  const setQuantity = (id, value) => setChosen((m) => new Map(m).set(id, value));
  const validQuantity = (q) => Number.isInteger(q) && q >= 1;
  const badQuantity = [...chosen.values()].some((q) => !validQuantity(q));

  const submit = (e) => {
    e.preventDefault();
    if (badQuantity) return;
    save.mutate(
      {
        id: pkg?.id,
        body: {
          name: name.trim(),
          description: description.trim() || null,
          hourlyPrice,
          dailyPrice,
          tools: [...chosen].map(([toolId, quantity]) => ({ toolId, quantity })),
          image,
        },
        previousTools: initialTools,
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
        <Input
          label={pkg?.imageUrl ? 'استبدال الصورة (اختياري)' : 'صورة الباقة (اختياري)'}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setImage(e.target.files?.[0] ?? null)}
          error={fields.image}
          hint="JPG أو PNG أو WebP، حتى 5 ميغابايت."
        />
        <fieldset>
          <legend className="mb-2 font-bold">أدوات الباقة</legend>
          <p className="mb-3 text-caption font-normal text-ink-muted">
            تُحجز الباقة على قطع الشركة فقط (C12). الوديعة تُحسب لكل أداة.
          </p>
          <div className="grid max-h-64 gap-2 overflow-y-auto sm:grid-cols-2">
            {tools.map((t) => {
              const owner = Boolean(t.ownerId);
              const id = Number(t.id);
              const checked = chosen.has(id);
              const quantity = chosen.get(id);
              const quantityId = `pkg-qty-${id}`;
              return (
                <div
                  key={t.id}
                  className={cn(
                    'flex items-center gap-3 rounded-control border p-3 transition',
                    owner
                      ? 'border-stone-line bg-stone/60 text-ink-muted'
                      : checked
                        ? 'border-teal-700 bg-teal-50/60'
                        : 'border-stone-line',
                  )}
                >
                  <label
                    className={cn(
                      'flex flex-1 items-center gap-3',
                      owner ? 'cursor-not-allowed' : 'cursor-pointer',
                    )}
                  >
                    <input
                      type="checkbox"
                      disabled={owner}
                      checked={checked}
                      onChange={() => toggle(id)}
                      className="h-4 w-4 accent-teal-700"
                    />
                    <span className="flex-1 font-semibold">{t.name}</span>
                  </label>
                  {owner ? (
                    <span className="inline-flex items-center gap-1 text-caption">
                      <UserRound aria-hidden="true" className="h-3.5 w-3.5" />
                      أداة مالك
                    </span>
                  ) : checked ? (
                    <span className="flex items-center gap-2">
                      <label htmlFor={quantityId} className="text-caption text-ink-muted">
                        الكمية
                      </label>
                      <input
                        id={quantityId}
                        type="number"
                        inputMode="numeric"
                        min={1}
                        step={1}
                        dir="ltr"
                        value={Number.isNaN(quantity) ? '' : quantity}
                        onChange={(e) => setQuantity(id, e.target.valueAsNumber)}
                        aria-invalid={!validQuantity(quantity)}
                        className="ltr-nums w-16 rounded-control border border-stone-line bg-white px-2 py-1 text-center focus:border-teal-700"
                      />
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
          {badQuantity ? (
            <p role="alert" className="mt-2 text-caption text-status-danger">
              الكمية عدد صحيح من 1 فأكثر.
            </p>
          ) : null}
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

/** Packages (P7.4). The backend has no delete: a package is hidden or shown. */
export default function AdminPackagesPage() {
  const packages = useAdminPackages();
  const tools = useAllAdminTools();
  const toggle = useTogglePackage();
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);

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
                  <p className="flex items-center gap-2 text-caption text-teal-700">
                    باقة · {formatDuration(p.toolIds.length, 'TOOL')}
                    {p.isActive ? (
                      <Badge tone="available">ظاهرة</Badge>
                    ) : (
                      <Badge tone="neutral">مخفية</Badge>
                    )}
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
                  <Button
                    variant="quiet"
                    size="sm"
                    onClick={() => {
                      toggle.reset();
                      setToggling(p);
                    }}
                    startIcon={
                      p.isActive ? (
                        <EyeOff aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <Eye aria-hidden="true" className="h-4 w-4" />
                      )
                    }
                  >
                    {p.isActive ? 'إخفاء' : 'إظهار'}
                  </Button>
                </div>
              </div>
              {p.description ? (
                <p className="text-caption font-normal text-ink-muted">{p.description}</p>
              ) : null}
              <ul className="flex flex-wrap gap-2">
                {p.tools.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-full border border-stone-line bg-stone px-3 py-0.5 text-caption font-normal"
                  >
                    {t.name ?? `#${t.id}`}
                    {t.quantity > 1 ? ` × ${t.quantity}` : ''}
                    {t.isActive === false ? ' (مخفية)' : ''}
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
      {toggling ? (
        <ConfirmDialog
          open
          onClose={() => setToggling(null)}
          onConfirm={() =>
            toggle.mutate(toggling.id, {
              onSuccess: () => {
                toast.success(toggling.isActive ? 'أُخفيت الباقة' : 'أُظهرت الباقة');
                setToggling(null);
              },
            })
          }
          title={
            toggling.isActive ? `إخفاء باقة ${toggling.name}؟` : `إظهار باقة ${toggling.name}؟`
          }
          description={
            toggling.isActive
              ? 'تختفي من الكتالوج ولا تُحجز. الحجوزات القائمة تبقى كما هي.'
              : 'تظهر في الكتالوج ويمكن حجزها.'
          }
          confirmLabel={toggling.isActive ? 'إخفاء' : 'إظهار'}
          loading={toggle.isPending}
          error={toggle.error}
        />
      ) : null}
    </div>
  );
}
