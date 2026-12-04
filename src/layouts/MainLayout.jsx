import { Outlet, useLocation, useMatches } from 'react-router-dom';
import { m } from 'framer-motion';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { cn } from '@/utils/cn';

/**
 * Public and customer pages (from 360 px). Routes with `handle: { fullBleed: true }` lay out
 * their own full-width bands (home, catalog); the others get the centred container.
 */
export function MainLayout() {
  const fullBleed = useMatches().some((match) => match.handle?.fullBleed);
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className={cn('w-full flex-1 outline-none', !fullBleed && 'container-page py-6 sm:py-8')}
      >
        {/* Each page eases in (keyed by path, so filters in the query string do not replay it). */}
        <m.div
          key={pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </m.div>
      </main>
      <Footer />
    </div>
  );
}
