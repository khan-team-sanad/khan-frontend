import { useState } from 'react';
import { Info, Settings } from 'lucide-react';
import { useSaveSettings, useSettings } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatDate } from '@/utils/formatDate';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { FormAlert } from '@/components/common/FormAlert';
import { MoneyInput } from '@/components/common/MoneyInput';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';

const isPercent = (v) => Number.isInteger(v) && v >= 0 && v <= 100;

/** A 0–100 integer field; empty stays NaN so validation can name it. */
function PercentInput({ value, onChange, ...props }) {
  return (
    <Input
      type="number"
      inputMode="numeric"
      dir="ltr"
      min={0}
      max={100}
      step={1}
      required
      value={value === null || Number.isNaN(value) ? '' : value}
      onChange={(e) => onChange(e.target.value === '' ? Number.NaN : Number(e.target.value))}
      {...props}
    />
  );
}

function SettingsForm({ initial }) {
  const save = useSaveSettings();
  const [protection, setProtection] = useState(initial.protectionFeePercent);
  const [rate, setRate] = useState(initial.technicianCommissionRate);
  const [pricePerKm, setPricePerKm] = useState(initial.pricePerKm);
  const [minimumDeliveryFee, setMinimum] = useState(initial.minimumDeliveryFee);
  const [local, setLocal] = useState({});
  const fields = { ...(save.error?.fields ?? {}), ...local };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!isPercent(protection)) errs.protectionFeePercent = 'نسبة صحيحة من 0 إلى 100.';
    if (!isPercent(rate)) errs.technicianCommissionRate = 'نسبة صحيحة من 0 إلى 100.';
    setLocal(errs);
    if (Object.keys(errs).length) return;
    save.mutate(
      {
        values: {
          protectionFeePercent: protection,
          technicianCommissionRate: rate,
          pricePerKm,
          minimumDeliveryFee,
        },
        previous: initial,
      },
      { onSuccess: () => toast.success('حُفظت الإعدادات') },
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <PercentInput
          label="رسم الحماية (% من الإيجار)"
          value={protection}
          onChange={setProtection}
          error={fields.protectionFeePercent}
          hint="يدفعه الزبون إن اختار الحماية."
        />
        <PercentInput
          label="نسبة الفني من أجره (%)"
          value={rate}
          onChange={setRate}
          error={fields.technicianCommissionRate}
          hint="تُحفظ لقطة منها مع كل طلب فني (C64)."
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput
          label="سعر الكيلومتر"
          required
          value={pricePerKm}
          onChange={setPricePerKm}
          error={fields.pricePerKm}
        />
        <MoneyInput
          label="الحد الأدنى لرسم التوصيل"
          required
          value={minimumDeliveryFee}
          onChange={setMinimum}
          error={fields.minimumDeliveryFee}
        />
      </div>
      {save.error && !Object.keys(save.error.fields ?? {}).length ? (
        <FormAlert>{save.error.message}</FormAlert>
      ) : null}
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption font-normal text-ink-muted">
          {initial.updatedAt ? `آخر تعديل ${formatDate(initial.updatedAt)}` : ''}
        </span>
        <Button type="submit" variant="secondary" loading={save.isPending}>
          حفظ الإعدادات
        </Button>
      </div>
    </form>
  );
}

/**
 * Settings (P7.9, C65, C66): the backend's four keys (PROTECTION_FEE_PERCENT,
 * TECHNICIAN_COMMISSION_PERCENT, PRICE_PER_KM, MINIMUM_DELIVERY_FEE), each saved on its own. The buffer, grace period, cancel
 * window and HQ live in the backend env and have no field here (P7 acceptance 5).
 */
export default function AdminSettingsPage() {
  const query = useSettings();
  return (
    <div className="max-w-2xl">
      <AdminPageHeader title="الإعدادات" subtitle="أربعة إعدادات يعدّلها الأدمن." />
      <section className="rounded-card border border-stone-line/70 bg-white p-6 shadow-soft">
        <h2 className="mb-5 flex items-center gap-2 font-bold">
          <Settings aria-hidden="true" className="h-5 w-5 text-teal-700" />
          التسعير والعمولة
        </h2>
        {query.isPending ? (
          <Skeleton className="h-48 rounded-control" />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => query.refetch()} />
        ) : (
          <SettingsForm key={query.data.updatedAt ?? 'settings'} initial={query.data} />
        )}
      </section>
      <p className="mt-4 flex items-start gap-2 text-caption font-normal text-ink-muted">
        <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
        الفاصل بين الحجوزات، وفترة السماح، ومهلة إلغاء الزبون، وموقع المقر تُضبط في إعدادات الخادم،
        لا هنا.
      </p>
    </div>
  );
}
