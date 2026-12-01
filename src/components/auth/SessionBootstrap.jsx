import { useEffect } from 'react';
import { useMe } from '@/hooks/queries/useMe';
import { useAuthStore } from '@/store/authStore';

/**
 * Validates a stored session with GET /me on load and when the window regains focus (P2.8).
 * A banned or expired session is ended by the API client on this first request (C43).
 * Keeps the session snapshot (role, name) in step with the server. Renders nothing.
 */
export function SessionBootstrap() {
  const me = useMe();
  const updateUser = useAuthStore((s) => s.updateUser);

  useEffect(() => {
    if (me.data) {
      updateUser({
        id: me.data.id,
        phone: me.data.phone,
        fullName: me.data.fullName,
        role: me.data.role,
      });
    }
  }, [me.data, updateUser]);

  return null;
}
