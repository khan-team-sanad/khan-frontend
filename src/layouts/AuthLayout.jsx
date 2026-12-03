import { Link, Outlet } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { Logo } from '@/components/layout/Logo';
import authBackground from '@/assets/auth-bg.webp';

/**
 * Login, registration and password recovery. The tools illustration fills the page (its
 * centre is left empty for the form), with the logo above a white card. The illustration is
 * decorative, so it is a CSS background and says nothing to screen readers.
 */
export function AuthLayout() {
  return (
    <div
      className="relative flex min-h-screen flex-col bg-stone bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: `url(${authBackground})` }}
    >
      <header className="container-page flex items-center justify-between py-5">
        <Link
          to={paths.home}
          className="no-underline hover:no-underline"
          aria-label="خان: الصفحة الرئيسية"
        >
          <Logo variant="horizontal" className="h-10" />
        </Link>
        <Link
          to={paths.home}
          className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-caption text-teal-700 no-underline shadow-soft backdrop-blur hover:bg-white hover:no-underline"
        >
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
          العودة إلى الموقع
        </Link>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-4 pb-12 pt-4">
        <m.main
          id="main"
          className="w-full max-w-md rounded-card border border-stone-line/70 bg-white/95 p-6 shadow-lift backdrop-blur-sm sm:p-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </m.main>
        <p className="mt-6 text-caption text-ink-muted">استأجر، استخدم، أعِد</p>
      </div>
    </div>
  );
}
