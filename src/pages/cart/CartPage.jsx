import { useNavigate } from 'react-router-dom';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, CalendarClock, LogIn, ShieldCheck, ShoppingBag, Wallet } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { useCartStore } from '@/store/cartStore';
import { formatDuration } from '@/utils/formatDuration';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CartItemRow } from '@/components/cart/CartItemRow';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

const NOTES = [
  { icon: CalendarClock, text: 'تختار الموعد والمدة في الخطوة التالية، ويُفحص التوافر حينها.' },
  { icon: Wallet, text: 'الودائع لكل أداة، وتُسترد عند الإرجاع السليم.' },
  { icon: ShieldCheck, text: 'كل الأسعار تظهر مفصّلة قبل تأكيد الحجز.' },
];

/**
 * The cart (P4.3): tools and packages together (C6), kept after closing the browser.
 * «متابعة الحجز» goes to /checkout; ProtectedRoute asks visitors to sign in and brings
 * them back.
 */
export default function CartPage() {
  const navigate = useNavigate();
  const items = useCartStore((s) => s.items);
  const remove = useCartStore((s) => s.remove);
  const signedIn = useAuthStore((s) => Boolean(s.token));

  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs items={[{ label: 'الرئيسية', to: paths.home }, { label: 'السلة' }]} />
      <div className="mb-8 mt-4 flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-display">السلة</h1>
        {items.length ? (
          <p className="text-ink-muted">{formatDuration(items.length, 'ITEM')}</p>
        ) : null}
      </div>

      {!items.length ? (
        <EmptyState
          icon={<ShoppingBag className="h-9 w-9" />}
          title="سلتك فارغة"
          description="أضف أدوات أو باقات، ثم اختر الموعد وأكّد الحجز."
          action={
            <Button to={paths.tools} variant="secondary">
              تصفّح الأدوات
            </Button>
          }
        />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <ul className="space-y-3" aria-label="عناصر السلة">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <m.li
                  key={`${item.kind}-${item.id}`}
                  layout
                  exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                >
                  <CartItemRow item={item} onRemove={() => remove(item)} />
                </m.li>
              ))}
            </AnimatePresence>
          </ul>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <div className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
              <h2 className="font-bold">الخطوة التالية</h2>
              <ul className="mt-4 space-y-3">
                {NOTES.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex gap-3 text-caption font-normal text-ink-muted">
                    <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
                    {text}
                  </li>
                ))}
              </ul>
              <Button
                size="lg"
                fullWidth
                className="mt-6"
                onClick={() => navigate(paths.checkout)}
                endIcon={<ArrowLeft aria-hidden="true" className="h-5 w-5" />}
              >
                متابعة الحجز
              </Button>
              {!signedIn ? (
                <p className="mt-3 flex items-center justify-center gap-1.5 text-caption font-normal text-ink-muted">
                  <LogIn aria-hidden="true" className="h-4 w-4" />
                  نطلب تسجيل الدخول قبل الحجز، ونعيدك إلى هنا.
                </p>
              ) : null}
            </div>
            <Button to={paths.tools} variant="quiet" fullWidth>
              إضافة أدوات أخرى
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
