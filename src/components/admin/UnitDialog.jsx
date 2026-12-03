import { useState } from 'react';
import { Info } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { useAdminUsers, useSaveUnit } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { FormAlert } from '@/components/common/FormAlert';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';

/**
 * Unit form on the backend's contract (P7.2, C2, C25, C65; khan-api «Tool Units»):
 * - new unit: code, and optionally an owner with the owner's integer percentage;
 * - existing unit: the code and, for an owner's unit, the percentage. The backend does not
 *   change a unit's status or owner here, and refuses edits while the unit is RENTED (OQ-45).
 *
 * @param {{ toolId: any, unit?: object | null, open: boolean, onClose: () => void }} props
 */
export function UnitDialog({ toolId, unit, open, onClose }) {
  const isNew = !unit;
  const owners = useAdminUsers({ role: ROLES.OWNER, pageSize: 100 });
  const save = useSaveUnit(toolId);
  const rented = unit?.status === TOOL_UNIT_STATUS.RENTED;
  const [code, setCode] = useState(unit?.code ?? '');
  const [ownerId, setOwnerId] = useState(String(unit?.ownerId ?? ''));
  const [rate, setRate] = useState(unit?.ownerCommissionRate ?? '');
  const [local, setLocal] = useState({});
  const fields = { ...(save.error?.fields ?? {}), ...local };
  const hasOwner = Boolean(ownerId);

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!code.trim()) errs.code = 'اكتب كود القطعة.';
    if (hasOwner && !(Number.isInteger(rate) && rate >= 0 && rate <= 100))
      errs.ownerCommissionRate = 'نسبة صحيحة من 0 إلى 100.';
    setLocal(errs);
    if (Object.keys(errs).length) return;
    save.mutate(
      {
        id: unit?.id,
        body: {
          code: code.trim(),
          ownerId: hasOwner ? Number(ownerId) : null,
          ownerCommissionRate: hasOwner ? rate : null,
        },
      },
      {
        onSuccess: () => {
          toast.success(isNew ? 'أُضيفت القطعة' : 'حُفظت القطعة');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isNew ? 'قطعة جديدة' : `القطعة ${unit.code}`}
      size="lg"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        {rented ? <FormAlert>القطعة عند زبون الآن: لا تُعدَّل حتى تُرجع.</FormAlert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="كود القطعة"
            dir="ltr"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            error={fields.code}
            placeholder="DRL-03"
            disabled={rented}
          />
          {isNew ? null : (
            <div className="space-y-1">
              <span className="block text-caption text-ink-muted">الحالة</span>
              <StatusBadge domain={STATUS_DOMAIN.UNIT} value={unit.status} />
            </div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {isNew ? (
            <Select
              label="المالك"
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              options={[
                { value: '', label: 'الشركة' },
                ...(owners.data?.items ?? []).map((o) => ({
                  value: String(o.id),
                  label: `${o.fullName ?? o.phone}`,
                })),
              ]}
              error={fields.ownerId}
            />
          ) : (
            <div className="space-y-1">
              <span className="block text-caption text-ink-muted">المالك</span>
              <p className="font-semibold">
                {unit.ownerId ? (unit.ownerName ?? 'مالك') : 'الشركة'}
              </p>
            </div>
          )}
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
              disabled={rented}
              value={rate}
              onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))}
              error={fields.ownerCommissionRate}
              hint="عدد صحيح من 0 إلى 100."
            />
          ) : null}
        </div>
        {!isNew ? (
          <p className="flex items-start gap-2 text-caption font-normal text-ink-muted">
            <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            الحالة تتغير بالتسليم والإرجاع. وتحويل القطعة إلى صيانة أو مفقودة غير متاح بعد في
            الخادم.
          </p>
        ) : null}

        {save.error && !Object.keys(save.error.fields ?? {}).length ? (
          <FormAlert>{save.error.message}</FormAlert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            تراجع
          </Button>
          <Button type="submit" variant="secondary" loading={save.isPending} disabled={rented}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
}
