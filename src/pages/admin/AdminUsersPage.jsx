import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Ban, Search, UserPlus, Users } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { useAdminUsers, useCreateUser } from '@/hooks/queries/useAdminManage';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { toast } from '@/store/uiStore';
import { formatNumber } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable, filterControl } from '@/components/admin/DataTable';
import { FormAlert } from '@/components/common/FormAlert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { RadioGroup } from '@/components/ui/Radio';

const ROLE_TABS = [
  { value: '', label: 'الكل' },
  ...ROLES.values.map((r) => ({ value: r, label: ROLES.label(r) })),
];

const PASSWORD_OK = /^(?=.*[A-Za-z\u0600-\u06FF])(?=.*\d).{8,}$/;

/** Create an owner (C2) or a technician (G9) account. */
function CreateUserDialog({ onClose, initialRole = ROLES.OWNER }) {
  const navigate = useNavigate();
  const create = useCreateUser();
  const [role, setRole] = useState(initialRole);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [local, setLocal] = useState({});
  const fields = { ...(create.error?.fields ?? {}), ...local };
  return (
    <Modal
      open
      onClose={onClose}
      title={initialRole === ROLES.TECHNICIAN ? 'إضافة فني' : 'حساب جديد'}
      description="الزبائن يسجلون بأنفسهم. هنا تنشئ حساب صاحب أداة أو فنّي."
      size="md"
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const errs = {};
          if (!firstName.trim()) errs.firstName = 'الاسم الأول مطلوب.';
          if (!lastName.trim()) errs.lastName = 'اسم العائلة مطلوب.';
          if (!phone.trim()) errs.phone = 'رقم الموبايل مطلوب.';
          if (!PASSWORD_OK.test(password))
            errs.password = 'كلمة السر 8 أحرف على الأقل، وفيها حرف ورقم.';
          setLocal(errs);
          if (Object.keys(errs).length) return;
          create.mutate(
            {
              role,
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              phone: phone.trim(),
              password,
            },
            {
              onSuccess: (user) => {
                toast.success('أُنشئ الحساب', `${ROLES.label(user.role)}: ${user.fullName}`);
                onClose();
                navigate(paths.adminUser(user.id));
              },
            },
          );
        }}
      >
        <RadioGroup
          name="new-user-role"
          legend="نوع الحساب"
          value={role}
          onChange={setRole}
          variant="cards"
          options={[
            {
              value: ROLES.OWNER,
              label: ROLES.label(ROLES.OWNER),
              description: 'يودع أدواته لدى الشركة ويرى أرباحه.',
            },
            {
              value: ROLES.TECHNICIAN,
              label: ROLES.label(ROLES.TECHNICIAN),
              description: 'يقبل طلبات الفني وينفذ الزيارات.',
            },
          ]}
          error={fields.role}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="الاسم الأول"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            error={fields.firstName}
          />
          <Input
            label="اسم العائلة"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            error={fields.lastName}
          />
        </div>
        <Input
          label="رقم الموبايل"
          type="tel"
          dir="ltr"
          inputMode="tel"
          placeholder="09XXXXXXXX"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          error={fields.phone}
        />
        <PasswordInput
          label="كلمة السر الأولى"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password}
          hint="8 أحرف على الأقل، وفيها حرف ورقم. يسلّمها الأدمن لصاحب الحساب."
        />
        {create.error && !Object.keys(create.error.fields ?? {}).length ? (
          <FormAlert>{create.error.message}</FormAlert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            تراجع
          </Button>
          <Button type="submit" variant="secondary" loading={create.isPending}>
            إنشاء الحساب
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Users (P7.6): role filter, search, and creating owner and technician accounts. */
export default function AdminUsersPage() {
  const [params, setParams] = useSearchParams();
  const role = params.get('role') ?? '';
  const q = params.get('q') ?? '';
  const page = Number.parseInt(params.get('page') ?? '1', 10) || 1;
  const query = useAdminUsers({ role, q: useDebounce(q, 300), page });
  const [creatingRole, setCreatingRole] = useState(null);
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
        title="المستخدمون"
        subtitle={query.data ? `${formatNumber(query.data.total)} مستخدماً` : ' '}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setCreatingRole(ROLES.TECHNICIAN)}
              startIcon={<UserPlus aria-hidden="true" className="h-5 w-5" />}
            >
              إضافة فني
            </Button>
            <Button
              onClick={() => setCreatingRole(ROLES.OWNER)}
              startIcon={<UserPlus aria-hidden="true" className="h-5 w-5" />}
            >
              حساب جديد
            </Button>
          </div>
        }
      />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="الدور" className="flex flex-wrap gap-2">
          {ROLE_TABS.map((t) => (
            <button
              key={t.value || 'all'}
              type="button"
              role="tab"
              aria-selected={role === t.value}
              onClick={() => set('role', t.value)}
              className={cn(
                'rounded-full border px-4 py-1.5 font-semibold transition',
                role === t.value
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-stone-line bg-white hover:border-teal-300',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <label className="relative">
          <span className="sr-only">بحث بالاسم أو الرقم</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={q}
            onChange={(e) => set('q', e.target.value, true)}
            placeholder="الاسم أو الرقم"
            className={cn(filterControl, 'w-64 ps-9')}
          />
        </label>
      </div>
      <DataTable
        query={query}
        rows={query.data?.items}
        caption="المستخدمون"
        empty={{ icon: <Users className="h-9 w-9" />, title: 'لا مستخدمين مطابقين' }}
        rowClassName={(u) => u.isBanned && 'bg-status-dangerBg/30'}
        columns={[
          {
            key: 'name',
            header: 'الاسم',
            cell: (u) => (
              <Link to={paths.adminUser(u.id)} className="font-bold text-ink hover:text-teal-700">
                {u.fullName ?? '—'}
              </Link>
            ),
          },
          {
            key: 'phone',
            header: 'الرقم',
            cell: (u) => <span className="ltr-nums text-caption">{u.phone}</span>,
          },
          {
            key: 'role',
            header: 'الدور',
            cell: (u) => (
              <Badge tone={u.role === ROLES.ADMIN ? 'rented' : 'neutral'}>
                {ROLES.label(u.role)}
              </Badge>
            ),
          },
          {
            key: 'noshow',
            header: 'عدم الحضور',
            cell: (u) => (
              <span
                className={cn('ltr-nums font-semibold', u.noShowCount > 0 && 'text-status-danger')}
              >
                {formatNumber(u.noShowCount)}
              </span>
            ),
          },
          {
            key: 'status',
            header: 'الحساب',
            cell: (u) =>
              u.isBanned ? (
                <Badge tone="danger" icon={<Ban className="h-3.5 w-3.5" />}>
                  محظور
                </Badge>
              ) : (
                <Badge tone="available">نشط</Badge>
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
              const n = new URLSearchParams(prev);
              if (p > 1) n.set('page', String(p));
              else n.delete('page');
              return n;
            })
          }
          className="pt-6"
        />
      ) : null}
      {creatingRole ? (
        <CreateUserDialog
          initialRole={creatingRole}
          onClose={() => setCreatingRole(null)}
        />
      ) : null}
    </div>
  );
}
