import { useState } from 'react';
import { useAdminCategories } from '@/hooks/queries/useAdminManage';
import { OwnerUserPicker } from '@/components/admin/OwnerUserPicker';
import { FormAlert } from '@/components/common/FormAlert';
import { MoneyInput } from '@/components/common/MoneyInput';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { Textarea } from '@/components/ui/Textarea';

/**
 * The amounts a tool carries on the backend (khan-api collection). Protection is no longer
 * per tool: it is a percentage of the rent in the settings (PROTECTION_FEE_PERCENT, OQ-41).
 */
const MONEY = [
  ['hourlyPrice', 'سعر الساعة'],
  ['dailyPrice', 'سعر اليوم'],
  ['depositAmount', 'الوديعة'],
  ['technicianFee', 'أجر الفني'],
];

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

export const EMPTY_TOOL = Object.freeze({
  name: '',
  description: '',
  categoryId: '',
  hourlyPrice: null,
  dailyPrice: null,
  depositAmount: null,
  technicianFee: 0,
  isActive: true,
});

/** Unit codes typed one per line or separated by commas. */
const splitCodes = (text) =>
  text
    .split(/[\n,،]+/)
    .map((c) => c.trim())
    .filter(Boolean);

/** Shape the API expects. No arithmetic: values are what the admin typed. */
function toBody(v) {
  return {
    name: v.name.trim(),
    description: v.description.trim() || null,
    categoryId: v.categoryId ? Number(v.categoryId) : null,
    hourlyPrice: v.hourlyPrice,
    dailyPrice: v.dailyPrice,
    depositAmount: v.depositAmount,
    technicianFee: v.technicianFee,
    isActive: v.isActive,
  };
}

/**
 * Tool model form (P7.1, C2, C19, C66): name, description, category, the four amounts
 * (multiples of 5 via MoneyInput) and activation. Creating a tool also takes its main image
 * and its first unit codes, because the backend creates them together.
 *
 * @param {{ initial?: object, isNew?: boolean, onSubmit: (body: object) => void, saving?: boolean, error?: { message?: string, fields?: Record<string,string> } | null, submitLabel?: string, onCancel?: () => void }} props
 */
export function ToolForm({
  initial = EMPTY_TOOL,
  isNew = false,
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
    technicianFee: initial.technicianFee ?? 0,
    categoryId: initial.categoryId ? String(initial.categoryId) : '',
  }));
  const [image, setImage] = useState(null);
  const [codes, setCodes] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [ownerRate, setOwnerRate] = useState('');
  const [local, setLocal] = useState({});
  const set = (patch) => setValues((v) => ({ ...v, ...patch }));
  const fields = { ...(error?.fields ?? {}), ...local };
  const hasOwner = Boolean(ownerId);

  const submit = (e) => {
    e.preventDefault();
    const missing = {};
    if (!values.name.trim()) missing.name = 'اكتب اسم الأداة.';
    if (!values.categoryId) missing.categoryId = 'اختر القسم.';
    MONEY.forEach(([k]) => {
      if (values[k] === null || Number.isNaN(values[k])) missing[k] = 'أدخل المبلغ.';
    });
    if (isNew) {
      if (!image) missing.image = 'اختر الصورة الأساسية.';
      else if (!IMAGE_TYPES.includes(image.type)) missing.image = 'JPG أو PNG أو WebP فقط.';
      else if (image.size > IMAGE_MAX_BYTES) missing.image = 'الصورة 5 ميغابايت على الأكثر.';
      if (!splitCodes(codes).length) missing.units = 'اكتب كود قطعة واحدة على الأقل.';
      if (hasOwner && !(Number.isInteger(ownerRate) && ownerRate >= 0 && ownerRate <= 100)) {
        missing.ownerCommissionRate = 'نسبة صحيحة من 0 إلى 100.';
      }
    }
    setLocal(missing);
    if (Object.keys(missing).length) return;
    onSubmit(
      isNew
        ? {
            ...toBody(values),
            image,
            unitCodes: splitCodes(codes),
            ownerId: hasOwner ? Number(ownerId) : null,
            ownerCommissionRate: hasOwner ? ownerRate : null,
          }
        : toBody(values),
    );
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
        كل المبالغ بالليرة ومن مضاعفات 5. أجر الفني 0 يعني أن الزبون لا يستطيع طلب فني لهذه الأداة.
        رسم الحماية نسبة من الإيجار تُضبط في الإعدادات.
      </p>

      {isNew ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="الصورة الأساسية"
              type="file"
              accept={IMAGE_TYPES.join(',')}
              required
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
              error={fields.image}
              hint="JPG أو PNG أو WebP، حتى 5 ميغابايت. تظهر في الكتالوج."
            />
            <Textarea
              label="أكواد القطع"
              rows={3}
              dir="ltr"
              required
              value={codes}
              onChange={(e) => setCodes(e.target.value)}
              error={fields.units}
              placeholder={'DRL-01\nDRL-02'}
              hint="كود لكل سطر. المالك أدناه يُطبَّق على كل هذه القطع."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <OwnerUserPicker
              label="مالك القطع"
              value={ownerId}
              onChange={setOwnerId}
              error={fields.ownerId}
            />
            {hasOwner ? (
              <Input
                label="نسبة المالك من الإيجار (%)"
                type="number"
                inputMode="numeric"
                dir="ltr"
                min={0}
                max={100}
                step={1}
                required
                value={ownerRate}
                onChange={(e) =>
                  setOwnerRate(e.target.value === '' ? '' : Number(e.target.value))
                }
                error={fields.ownerCommissionRate}
                hint="عدد صحيح من 0 إلى 100."
              />
            ) : null}
          </div>
        </div>
      ) : null}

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
