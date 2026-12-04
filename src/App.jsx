import { useEffect, useMemo } from 'react';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { LazyMotion, MotionConfig, domMax } from 'framer-motion';
import { queryClient } from '@/config/queryClient';
import { createAppRouter } from '@/routes/AppRoutes';
import { installSessionHandlers } from '@/routes/sessionHandlers';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { Toaster } from '@/components/ui/Toast';

export default function App() {
  const router = useMemo(() => createAppRouter(), []);

  // §5.2: 401 → /login?next=…; USER_BANNED → message and sign-out (C43).
  useEffect(() => installSessionHandlers(router, queryClient), [router]);

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        {/* domMax: layout animations too (the sliding nav and filter indicators). */}
        <LazyMotion features={domMax} strict>
          <MotionConfig reducedMotion="user">
            <RouterProvider router={router} />
            <Toaster />
          </MotionConfig>
        </LazyMotion>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
