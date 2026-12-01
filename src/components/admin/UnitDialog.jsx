import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { TOOL_UNIT_STATUS } from '@/constants/toolUnitStatus';
import { useAdminUsers, useAffectedBookings, useSaveUnit } from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { FormAlert } from '@/components/common/FormAlert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { AffectedBookingsList } from './AffectedBookingsList';

const MANUAL = [TOOL_UNIT_STATUS.AVAILABLE, TOOL_UNIT_STATUS.MAINTENANCE, TOOL_UNIT_STATUS.LOST];
const BLOCKING = [TOOL_UNIT_STATUS.MAINTENANCE, TOOL_UNIT_STATUS.LOST];

/**
 * Unit form (P7.2, P7.3; C2, C25, C38, C65, OQ-04): code, status (RENTED is set by the
 * handover only), owner and the owner's integer percentage. Switching to MAINTENANCE or
 * LOST shows the unit's future bookings, with links, and cancels nothing (C38).
 *
 * @param {{ toolId: any, unit?: object | null, toolOwnerId?: any, open: boolean, onClose: () => void }} props
 */
export function UnitDialog({ toolId, unit, toolOwnerId, open, onClose }) {
  const owners = useAdminUsers({ role: ROLES.OWNER, pageSize: 100 });
  const save = useSaveUnit(toolId);
  const rented = unit?.status === TOOL_UNIT_STATUS.RENTED;
  const [code, setCode] = useState(unit?.code ?? '');
  const [status, setStatus] = useState(unit?.status ?? TOOL_UNIT_STATUS.AVAILABLE);
  const [ownerId, setOwnerId] = useState(String(unit?.ownerId ?? toolOwnerId ?? ''));
  const [rate, setRate] = useState(unit?.ownerCommissionRate ?? '');
  const goesOut = unit && BLOCKING.includes(status) && unit.status !== status;
  const affected = useAffectedBookings(unit?.id, { enabled: Boolean(goesOut) });
  const fields = save.error?.fields ?? {};

  const submit = (e) => {
    e.preventDefault();
    save.mutate(
      {
        id: unit?.id,
        body: {
          code: code.trim(),
          status,
          ownerId: ownerId ? Number(ownerId) : null,
          ownerCommissionRate: ownerId ? Number(rate) : null,
        },
      },
      {
        onSuccess: () => {
          toast.success(unit ? 'حُفظت القطعة' : 'أُضيفت القطعة');
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={unit ? `القطعة ${unit.code}` : 'قطعة جديدة'}
      size="lg"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="كود القطعة"
            dir="ltr"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            error={fields.code}
            placeholder="DRL-03"
          />
          <Select
            label="الحالة"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={rented}
            options={(rented ? [TOOL_UNIT_STATUS.RENTED] : MANUAL).map((s) => ({
              value: s,
              label: TOOL_UNIT_STATUS.label(s),
            }))}
            hint={
              rented ? 'القطعة عند زبون: تتغير حالتها بالإرجاع.' : '«مؤجَّرة» تُضبط بالتسليم وحده.'
            }
            error={fields.status}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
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
            hint="قطع الموديل كلها للشركة أو لمالك واحد."
            error={fields.ownerId}
          />
          {ownerId ? (
            <Input
              label="نسبة المالك من الإيجار (%)"
              type="number"
              inputMode="numeric"
              dir="ltr"
              min={0}
              max={100}
              step={1}
              required
              value={rate}
              onChange={(e) => setRate(e.target.value === '' ? '' : Number(e.target.value))}
              error={fields.ownerCommissionRate}
              hint="عدد صحيح من 0 إلى 100. تُحفظ لقطة منها مع كل ربح."
            />
          ) : null}
        </div>

        {goesOut ? (
          <section className="space-y-3 rounded-card border border-status-danger/25 bg-status-dangerBg/40 p-4">
            <p className="flex items-center gap-2 font-bold">
              <AlertTriangle aria-hidden="true" className="h-5 w-5 text-status-danger" />
              الحجوزات القادمة على هذه القطعة
            </p>
            <p className="text-caption font-normal">
              لن يُلغى أي حجز تلقائياً. عالج كل حجز يدوياً: بديل أو انتظار أو إلغاء.
            </p>
            {affected.isPending ? (
              <p className="text-caption">جارٍ التحميل…</p>
            ) : (
              <AffectedBookingsList bookings={affected.data ?? []} />
            )}
          </section>
        ) : null}

        {save.error && !Object.keys(fields).length ? (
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
