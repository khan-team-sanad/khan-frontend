import { Link, Outlet } from 'react-router-dom';
import { m } from 'framer-motion';
import { ArrowRight, Banknote, CalendarCheck, Truck } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { Logo } from '@/components/layout/Logo';

const POINTS = [
  { icon: CalendarCheck, text: 'احجز بالساعة أو باليوم، ويُؤكَّد حجزك فوراً.' },
  { icon: Truck, text: 'استلم من المقر أو اطلب التوصيل إلى موقعك.' },
  { icon: Banknote, text: 'ادفع نقداً عند التسليم، دون أي دفع عبر الموقع.' },
];

/**
 * Login, registration and password recovery. On large screens: a brand panel (stone logo on
 * deep teal; text meets 4.5:1, G10) beside the form. On phones: the logo mark above a full-width card.
 */
export function AuthLayout() {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-teal-700 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <span
          aria-hidden="true"
          className="bg-diamonds pointer-events-none absolute inset-0 text-white/[0.07]"
        />
        <Link
          to={paths.home}
          className="relative inline-flex w-fit items-center gap-2 text-stone no-underline hover:underline"
        >
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
          العودة إلى الموقع
        </Link>
        <div className="relative space-y-10">
          <Logo width={200} withTagline className="text-stone" taglineClassName="text-stone" />
          <ul className="max-w-sm space-y-4">
            {POINTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-stone">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone text-teal-700"
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="pt-1 font-semibold">{text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-caption text-stone">خان · تأجير الأدوات</p>
      </aside>

      <div className="flex min-h-screen flex-col items-center px-4 py-8 sm:justify-center sm:py-12">
        <Link
          to={paths.home}
          className="mb-8 no-underline hover:no-underline lg:hidden"
          aria-label="خان: الصفحة الرئيسية"
        >
          <Logo variant="mark" className="h-14" />
        </Link>
        <m.main
          id="main"
          className="w-full max-w-md rounded-card border border-stone-line/70 bg-white p-6 shadow-lift sm:p-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </m.main>
      </div>
    </div>
  );
}
