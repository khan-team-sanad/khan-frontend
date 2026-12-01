import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { ROLES } from '@/constants/roles';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { db } from '../db';
import { mockClock } from '../devState';
import { MOCK_ENV, MOCK_PASSWORD } from '../mockEnv';
import { randomToken } from '../rules/auth';
import { publicUser } from '../handlers/guard';

/**
 * One-click user switching and ban toggling for testing (§7.12, P2 acceptance 6).
 * Signing in here creates a real mock session, exactly as POST /auth/login would.
 */
export function UsersCard({ users, bookings }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const current = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const logout = useAuthStore((s) => s.logout);

  function signInAs(user) {
    const token = randomToken('tok');
    db.insert('sessions', { token, userId: user.id, createdAt: mockClock.iso() });
    queryClient.clear();
    const { id, phone, fullName, role } = publicUser(user);
    setSession({ token, user: { id, phone, fullName, role } });
    navigate('/');
  }

  const noShows = (userId) =>
    bookings.filter((b) => b.customerId === userId && b.status === 'NO_SHOW').length;

  return (
    <Card>
      <CardTitle className="flex items-center gap-2">
        <Users aria-hidden="true" className="h-5 w-5 text-teal-700" />
        المستخدمون
      </CardTitle>
      <p className="mt-2 text-caption font-normal text-ink-muted">
        كلمة السر لكل المستخدمين:{' '}
        <bdi className="font-bold" dir="ltr">
          {MOCK_PASSWORD}
        </bdi>{' '}
        · كود التحقق الوهمي دائماً:{' '}
        <bdi className="font-bold" dir="ltr">
          {MOCK_ENV.otp.fixedCode}
        </bdi>
      </p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-start">
          <thead className="text-caption text-ink-muted">
            <tr>
              <th className="p-2 text-start">الاسم</th>
              <th className="p-2 text-start">الرقم</th>
              <th className="p-2 text-start">الدور</th>
              <th className="p-2 text-start">الحالة</th>
              <th className="p-2 text-start">
                <span className="sr-only">إجراءات</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-stone-line">
                <td className="p-2">
                  {user.fullName ?? '—'}
                  {current?.id === user.id ? (
                    <span className="ms-2 text-caption text-teal-700">(الحالي)</span>
                  ) : null}
                </td>
                <td className="p-2 ltr-nums" dir="ltr">
                  {user.phone}
                </td>
                <td className="p-2">{ROLES.label(user.role)}</td>
                <td className="p-2">
                  {user.isBanned ? (
                    <Badge tone="danger">محظور</Badge>
                  ) : (
                    <Badge tone="available">نشط</Badge>
                  )}
                  {noShows(user.id) ? (
                    <span className="ms-2 text-caption text-ink-muted">
                      لم يحضر {noShows(user.id)}
                    </span>
                  ) : null}
                </td>
                <td className="flex flex-wrap gap-2 p-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => signInAs(user)}
                    disabled={user.isBanned}
                  >
                    دخول
                  </Button>
                  <Button
                    size="sm"
                    variant="quiet"
                    onClick={() => db.update('users', user.id, { isBanned: !user.isBanned })}
                  >
                    {user.isBanned ? 'فك الحظر' : 'حظر'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {current ? (
        <div className="mt-4">
          <Button
            variant="quiet"
            size="sm"
            onClick={() => {
              logout();
              queryClient.clear();
            }}
          >
            تسجيل خروج المستخدم الحالي
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
