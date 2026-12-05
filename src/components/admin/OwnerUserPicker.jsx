import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Building2, Search, UserRound, X } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { useAdminUsers } from '@/hooks/queries/useAdminManage';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { cn } from '@/utils/cn';
import {
  FieldError,
  FieldHint,
  FieldLabel,
  controlClasses,
  describedBy,
  useFieldIds,
} from '@/components/ui/Field';
import { Badge } from '@/components/ui/Badge';

const OWNABLE = new Set([ROLES.CUSTOMER, ROLES.OWNER]);

/**
 * Searchable picker for unit owners: company, existing owners, or regular customers
 * (the backend promotes a customer to OWNER when the unit is saved).
 *
 * @param {{
 *   value: string,
 *   onChange: (userId: string) => void,
 *   label?: string,
 *   hint?: string,
 *   error?: string,
 *   disabled?: boolean,
 *   className?: string,
 * }} props
 */
export function OwnerUserPicker({
  value,
  onChange,
  label = 'المالك',
  hint = 'ابحث بالاسم أو الرقم. اختيار زبون يحوّله لصاحب أداة تلقائياً.',
  error,
  disabled,
  className,
}) {
  const { id, hintId, errorId } = useFieldIds();
  const listId = useId();
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const debouncedQ = useDebounce(q, 200);
  const users = useAdminUsers({ pageSize: 500 });

  const candidates = useMemo(() => {
    const items = (users.data?.items ?? []).filter((u) => OWNABLE.has(u.role) && !u.isBanned);
    const needle = debouncedQ.trim();
    if (!needle) return items.slice(0, 40);
    return items
      .filter(
        (u) =>
          (u.fullName ?? '').includes(needle) ||
          (u.phone ?? '').includes(needle) ||
          String(u.id) === needle,
      )
      .slice(0, 40);
  }, [users.data?.items, debouncedQ]);

  const selected = useMemo(() => {
    if (!value) return null;
    return (users.data?.items ?? []).find((u) => String(u.id) === String(value)) ?? null;
  }, [users.data?.items, value]);

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const pickCompany = () => {
    onChange('');
    setQ('');
    setOpen(false);
  };

  const pickUser = (u) => {
    onChange(String(u.id));
    setQ('');
    setOpen(false);
  };

  return (
    <div ref={rootRef} className={cn('relative space-y-1.5', className)}>
      {label ? (
        <FieldLabel htmlFor={id} required={false}>
          {label}
        </FieldLabel>
      ) : null}

      {selected ? (
        <div
          className={cn(
            controlClasses(Boolean(error)),
            'flex min-h-11 items-center justify-between gap-2',
            disabled && 'opacity-60',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-teal-700" />
            <span className="truncate font-semibold">{selected.fullName ?? selected.phone}</span>
            <span className="ltr-nums shrink-0 text-caption text-ink-muted">{selected.phone}</span>
            <Badge tone="neutral">{ROLES.label(selected.role)}</Badge>
          </span>
          {!disabled ? (
            <button
              type="button"
              className="rounded-control p-1 text-ink-muted hover:bg-stone hover:text-ink"
              aria-label="إزالة المالك (الشركة)"
              onClick={pickCompany}
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : (
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            id={id}
            type="search"
            autoComplete="off"
            disabled={disabled}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-describedby={describedBy({ hint, error, hintId, errorId })}
            placeholder="الشركة — أو ابحث عن مستخدم…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            className={cn(controlClasses(Boolean(error)), 'w-full ps-9')}
          />
        </div>
      )}

      {open && !selected && !disabled ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-auto rounded-control border border-stone-line bg-white py-1 shadow-lift"
        >
          <li role="option" aria-selected={!value}>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-3 py-2 text-start hover:bg-teal-50"
              onClick={pickCompany}
            >
              <Building2 aria-hidden="true" className="h-4 w-4 text-ink-muted" />
              <span className="font-semibold">الشركة</span>
              <span className="text-caption text-ink-muted">بدون مالك فردي</span>
            </button>
          </li>
          {users.isPending ? (
            <li className="px-3 py-2 text-caption text-ink-muted">جارٍ تحميل المستخدمين…</li>
          ) : null}
          {!users.isPending && candidates.length === 0 ? (
            <li className="px-3 py-2 text-caption text-ink-muted">لا نتائج مطابقة.</li>
          ) : null}
          {candidates.map((u) => (
            <li key={u.id} role="option" aria-selected={String(u.id) === String(value)}>
              <button
                type="button"
                className="flex w-full items-center gap-2 px-3 py-2 text-start hover:bg-teal-50"
                onClick={() => pickUser(u)}
              >
                <UserRound aria-hidden="true" className="h-4 w-4 shrink-0 text-teal-700" />
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {u.fullName ?? 'بدون اسم'}
                </span>
                <span className="ltr-nums shrink-0 text-caption text-ink-muted">{u.phone}</span>
                <Badge tone={u.role === ROLES.OWNER ? 'available' : 'neutral'}>
                  {ROLES.label(u.role)}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <FieldHint id={hintId}>{hint}</FieldHint>
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
