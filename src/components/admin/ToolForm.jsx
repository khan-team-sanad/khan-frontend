import { useState } from 'react';
import { useAdminCategories } from '@/hooks/queries/useAdminManage';
import { FormAlert } from '@/components/common/FormAlert';
import { MoneyInput } from '@/components/common/MoneyInput';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';

const MONEY = [
  ['hourlyPrice', 'سعر الساعة'],
  ['dailyPrice', 'سعر اليوم'],
  ['depositAmount', 'الوديعة'],
  ['protectionFee', 'رسم الحماية'],
  ['technicianFee', 'أجر الفني'],
];

export const EMPTY_TOOL = Object.freeze({
  name: '',
  description: '',
  categoryId: '',
  hourlyPrice: null,
  dailyPrice: null,
  depositAmount: null,
  protectionFee: null,
  technicianFee: 0,
  safetyVideoUrl: '',
  isActive: true,
});

/** Shape the API expects (AdminToolBody). No arithmetic: values are what the admin typed. */
function toBody(v) {
  return {
    name: v.name.trim(),
    description: v.description.trim() || null,
    categoryId: v.categoryId ? Number(v.categoryId) : null,
    hourlyPrice: v.hourlyPrice,
    dailyPrice: v.dailyPrice,
    depositAmount: v.depositAmount,
    protectionFee: v.protectionFee,
    technicianFee: v.technicianFee,
    safetyVideoUrl: v.safetyVideoUrl.trim() || null,
    isActive: v.isActive,
  };
}

/**
 * Tool model form (P7.1, C2, C19, C66): name, description, category, the five amounts
 * (multiples of 5 via MoneyInput), safety video link and activation.
 *
 * @param {{ initial?: object, onSubmit: (body: object) => void, saving?: boolean, error?: { message?: string, fields?: Record<string,string> } | null, submitLabel?: string, onCancel?: () => void }} props
 */
export function ToolForm({
  initial = EMPTY_TOOL,
  onSubmit,
  saving,
  error,
  submitLabel = 'حفظ',
  onCancel,
}) {
  const categories = useAdminCategories();
  const [values, setValues] = useState(() => ({
    ...EMPTY_TOOL,
    ...initial,
    description: initial.description ?? '',
    safetyVideoUrl: initial.safetyVideoUrl ?? '',
    categoryId: initial.categoryId ? String(initial.categoryId) : '',
  }));
  const [local, setLocal] = useState({});
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  const fields = { ...(error?.fields ?? {}), ...local };

  const submit = (e) => {
    e.preventDefault();
    const missing = {};
    if (!values.name.trim()) missing.name = 'اكتب اسم الأداة.';
    if (!values.categoryId) missing.categoryId = 'اختر القسم.';
    MONEY.forEach(([k]) => {
      if (values[k] === null || Number.isNaN(values[k])) missing[k] = 'أدخل المبلغ.';
    });
    setLocal(missing);
    if (Object.keys(missing).length) return;
    onSubmit(toBody(values));
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="اسم الأداة"
          required
          value={values.name}
          onChange={(e) => set({ name: e.target.value })}
          error={fields.name}
        />
        <Select
          label="القسم"
          required
          value={values.categoryId}
          onChange={(e) => set({ categoryId: e.target.value })}
          placeholder="اختر القسم"
          options={(categories.data ?? []).map((c) => ({ value: String(c.id), label: c.name }))}
          error={fields.categoryId}
        />
      </div>
      <Textarea
        label="الوصف"
        rows={3}
        value={values.description}
        onChange={(e) => set({ description: e.target.value })}
        error={fields.description}
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
        {MONEY.map(([key, label]) => (
          <MoneyInput
            key={key}
            label={label}
            required
            value={values[key]}
            onChange={(v) => set({ [key]: v })}
            error={fields[key]}
          />
        ))}
      </div>
      <p className="-mt-2 text-caption font-normal text-ink-muted">
        كل المبالغ بالليرة ومن مضاعفات 5. أجر الفني يُحسب على الأداة إن طلب الزبون فنّياً (C19).
      </p>
      <Input
        label="رابط فيديو الاستخدام الآمن"
        type="url"
        dir="ltr"
        placeholder="https://…"
        value={values.safetyVideoUrl}
        onChange={(e) => set({ safetyVideoUrl: e.target.value })}
        error={fields.safetyVideoUrl}
        hint="ملف فيديو مباشر أو رابط يوتيوب."
      />
      <Switch
        checked={values.isActive}
        onChange={(isActive) => set({ isActive })}
        label="مفعّلة في الكتالوج"
        description="الأداة غير المفعّلة لا تظهر للزبائن ولا تُحجز."
      />
      {error && !Object.keys(error.fields ?? {}).length ? (
        <FormAlert>{error.message}</FormAlert>
      ) : null}
      <div className="flex justify-end gap-2">
        {onCancel ? (
          <Button variant="quiet" onClick={onCancel}>
            تراجع
          </Button>
        ) : null}
        <Button type="submit" variant="secondary" loading={saving}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
