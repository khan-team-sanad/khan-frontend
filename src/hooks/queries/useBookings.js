import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { appConfig } from '@/config/appConfig';
import { CUSTOMER_FEATURE_ROLES } from '@/constants/roles';
import { BOOKING_STATUS } from '@/constants/bookingStatus';
import { bookingsService, cartService } from '@/services/bookings.service';
import { useAuthStore } from '@/store/authStore';

/** States shown under «الحالية» (P5.1); everything else is «السابقة». */
const CURRENT_STATUSES = [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.ACTIVE];
/** One request covers both tabs; the server pages by its own `limit`. */
const LIST_LIMIT = 50;

/**
 * The signed-in customer's server cart (khan-api Full). `data` is null when there is none.
 * Visitors and admins have no cart: the query stays idle.
 */
export function useCart() {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  return useQuery({
    queryKey: qk.cart,
    queryFn: cartService.get,
    enabled: Boolean(token) && CUSTOMER_FEATURE_ROLES.includes(role),
    staleTime: 15_000,
  });
}

/** Number of cart lines for the header badge (P4.2): packages count once. */
export function useCartCount() {
  return useCart().data?.count ?? 0;
}

/**
 * «حجوزاتي» (P5.1, Figma 2026-12-05). The backend filters by one status at a time, so one
 * list is read and grouped here: running now (ACTIVE), confirmed (CONFIRMED) and past, with
 * their counts for the header (statuses and counts, no amounts). Past is paged locally.
 * @param {{ page?: number }} [params]
 */
export function useMyBookings({ page = 1 } = {}) {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  return useQuery({
    queryKey: qk.bookings({ limit: LIST_LIMIT }),
    queryFn: () => bookingsService.list({ page: 1, pageSize: LIST_LIMIT }),
    enabled: Boolean(token) && CUSTOMER_FEATURE_ROLES.includes(role),
    placeholderData: keepPreviousData,
    select: (list) => {
      const pageSize = appConfig.pageSize;
      const active = list.items.filter((b) => b.status === BOOKING_STATUS.ACTIVE);
      const confirmed = list.items.filter((b) => b.status === BOOKING_STATUS.CONFIRMED);
      const past = list.items.filter((b) => !CURRENT_STATUSES.includes(b.status));
      return {
        active,
        confirmed,
        past: {
          items: past.slice((page - 1) * pageSize, page * pageSize),
          page,
          total: past.length,
          pageCount: Math.max(1, Math.ceil(past.length / pageSize)),
        },
      };
    },
  });
}

export function useBooking(id) {
  const token = useAuthStore((s) => s.token);
  const role = useAuthStore((s) => s.user?.role);
  return useQuery({
    queryKey: qk.booking(String(id)),
    queryFn: () => bookingsService.get(id),
    enabled:
      Boolean(token) &&
      CUSTOMER_FEATURE_ROLES.includes(role) &&
      id !== undefined &&
      id !== null &&
      id !== '',
  });
}
