import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/uiStore';

/** Starts a session from a { token, user } response and primes the profile cache. */
function useStartSession() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  return ({ token, user }) => {
    queryClient.clear();
    setSession({ token, user });
    queryClient.setQueryData(qk.me, user);
  };
}

export function useRequestOtp() {
  return useMutation({ mutationFn: authService.requestOtp });
}

export function useVerifyOtp() {
  return useMutation({ mutationFn: authService.verifyOtp });
}

/**
 * The welcome toast lives here, not in the page: starting the session makes GuestRoute leave
 * the auth screens at once, so page-level mutate callbacks would never run.
 */
export function useRegister() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authService.register,
    onSuccess: (session) => {
      startSession(session);
      toast.success('أهلاً بك في خان', 'تم إنشاء حسابك وتسجيل دخولك.');
    },
  });
}

export function useLogin() {
  const startSession = useStartSession();
  return useMutation({ mutationFn: authService.login, onSuccess: startSession });
}

export function useResetPassword() {
  return useMutation({ mutationFn: authService.resetPassword });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((s) => s.updateUser);
  return useMutation({
    mutationFn: authService.updateMe,
    onSuccess: (user) => {
      queryClient.setQueryData(qk.me, user);
      updateUser({ fullName: user.fullName });
    },
  });
}

/**
 * Sign out (OQ-33): asks the server to revoke the token without waiting for it, and always
 * clears the local session and cache at once, even offline or if the call fails.
 */
export function useLogout() {
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  return () => {
    const token = useAuthStore.getState().token;
    if (token) authService.logout(token).catch(() => {});
    logout();
    queryClient.clear();
  };
}
