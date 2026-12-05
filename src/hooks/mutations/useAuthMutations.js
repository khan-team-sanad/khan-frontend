import { useMutation, useQueryClient } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { toast } from '@/store/uiStore';

/** Starts a session from { token, refreshToken, user } and primes the profile cache. */
function useStartSession() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  return ({ token, refreshToken, user }) => {
    queryClient.clear();
    setSession({ token, refreshToken, user });
    queryClient.setQueryData(qk.me, user);
  };
}

/** Recovery only: a registration code is sent by useRegister (OQ-38). */
export function useRequestOtp() {
  return useMutation({ mutationFn: authService.requestOtp });
}

/**
 * Registration step 1 (OQ-38): name, phone and password; the backend then texts the code.
 * No session yet.
 */
export function useRegister() {
  return useMutation({ mutationFn: authService.register });
}

/**
 * The code step. For registration the backend may sign in at once: the session and the
 * welcome toast start here, not in the page, because starting the session makes GuestRoute
 * leave the auth screens at once.
 */
export function useVerifyOtp() {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authService.verifyOtp,
    onSuccess: (result) => {
      if (result?.session) {
        startSession(result.session);
        toast.success('أهلاً بك في خان', 'تم تفعيل حسابك وتسجيل دخولك.');
      }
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
    // The backend may answer without the user: then keep ours with the new names.
    onSuccess: (user, { firstName, lastName }) => {
      const names = user
        ? { fullName: user.fullName, firstName: user.firstName, lastName: user.lastName }
        : { fullName: `${firstName} ${lastName}`.trim(), firstName, lastName };
      queryClient.setQueryData(qk.me, (old) => user ?? (old ? { ...old, ...names } : old));
      updateUser(names);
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
