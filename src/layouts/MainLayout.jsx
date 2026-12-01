import { Outlet, useMatches } from 'react-router-dom';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { cn } from '@/utils/cn';

/**
 * Public and customer pages (from 360 px). Routes with `handle: { fullBleed: true }` lay out
 * their own full-width bands (home, catalog); the others get the centred container.
 */
export function MainLayout() {
  const fullBleed = useMatches().some((match) => match.handle?.fullBleed);
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main
        id="main"
        tabIndex={-1}
        className={cn('w-full flex-1 outline-none', !fullBleed && 'container-page py-6 sm:py-8')}
      >
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
