import { Link } from 'react-router-dom';
import { Banknote, Truck, Wallet } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { useAuthStore } from '@/store/authStore';
import { Logo } from './Logo';
import { PUBLIC_NAV } from './navigation';

const FACTS = [
  { icon: Banknote, text: 'الدفع نقداً عند التسليم' },
  { icon: Truck, text: 'استلام من المقر أو توصيل' },
  { icon: Wallet, text: 'الوديعة تُسترد عند الإرجاع السليم' },
];

/** Footer on ink: stone logo (approved pair, guide p. 5), links in teal-300 (7.3:1). */
export function Footer() {
  const user = useAuthStore((s) => s.user);
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto overflow-hidden bg-ink text-stone">
      <span
        aria-hidden="true"
        className="bg-diamonds pointer-events-none absolute inset-0 text-teal/[0.06]"
      />
      <div className="container-page relative grid gap-10 py-12 md:grid-cols-[auto_1fr_1fr_1.3fr]">
        <Link
          to={paths.home}
          className="justify-self-start no-underline hover:no-underline"
          aria-label="خان: الصفحة الرئيسية"
        >
          <Logo width={96} className="text-stone" />
        </Link>

        <nav aria-label="روابط التذييل" className="space-y-3">
          <p className="text-caption text-stone/60">تصفّح</p>
          <ul className="space-y-2">
            {PUBLIC_NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-teal-300">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3">
          <p className="text-caption text-stone/60">حسابك</p>
          <ul className="space-y-2">
            {user ? (
              <>
                <li>
                  <Link to={paths.accountBookings} className="text-teal-300">
                    حجوزاتي
                  </Link>
                </li>
                <li>
                  <Link to={paths.accountProfile} className="text-teal-300">
                    الملف الشخصي
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link to={paths.login} className="text-teal-300">
                    تسجيل الدخول
                  </Link>
                </li>
                <li>
                  <Link to={paths.register} className="text-teal-300">
                    إنشاء حساب
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>

        <ul className="space-y-3">
          {FACTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-teal-300"
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="text-stone/90">{text}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative border-t border-white/10">
        <p className="container-page py-5 text-caption font-normal text-stone/60">
          <bdi className="ltr-nums">© {year}</bdi> خان · استأجر، استخدم، أعِد
        </p>
      </div>
    </footer>
  );
}
