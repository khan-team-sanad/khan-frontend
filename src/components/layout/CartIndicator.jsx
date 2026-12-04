import { Link } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { paths } from '@/routes/routePaths';
import { useCartCount } from '@/hooks/queries/useBookings';
import { useAuthStore } from '@/store/authStore';
import { formatNumber } from '@/utils/formatPrice';

/** Cart link with the number of lines (P4.2). The badge pops when the count changes. */
export function CartIndicator() {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  const count = useCartCount();
  // Admin has no customer cart; customers, owners and technicians do (C68).
  if (token && !CUSTOMER_FEATURE_ROLES.includes(role)) return null;

  const label = count ? `السلة: ${formatNumber(count)} عناصر` : 'السلة فارغة';
  return (
    <Link
      to={paths.cart}
      aria-label={label}
      data-cart-target
      className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink no-underline transition hover:bg-stone hover:text-teal-700 hover:no-underline"
    >
      <ShoppingBag aria-hidden="true" className="h-[22px] w-[22px]" />
      <AnimatePresence>
        {count > 0 ? (
          <m.span
            key={count}
            aria-hidden="true"
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 22 }}
            className="ltr-nums absolute -end-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-teal-700 px-1 text-[11px] font-bold leading-none text-white"
          >
            {formatNumber(count)}
          </m.span>
        ) : null}
      </AnimatePresence>
    </Link>
  );
}
