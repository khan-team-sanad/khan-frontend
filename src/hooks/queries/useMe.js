import { useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';

/** The signed-in user's profile (G2). Disabled for visitors. */
export function useMe({ enabled = true } = {}) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: qk.me,
    queryFn: authService.getMe,
    enabled: Boolean(token) && enabled,
    staleTime: 5 * 60_000,
  });
}
