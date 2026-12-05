import { Link } from 'react-router-dom';
import { ChevronLeft, Package } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { usePrefetchPackage } from '@/hooks/queries/usePrefetch';

/**
 * The packages that contain this tool (GET /tools/:id `packageTools`), each a link to its
 * page. Nothing renders when the tool is in no package.
 *
 * @param {{ packages: { id: any, name: string, quantity: number }[] }} props
 */
export function ToolInPackages({ packages }) {
  const prefetch = usePrefetchPackage();
  if (!packages?.length) return null;
  return (
    <section
      aria-labelledby="tool-packages"
      className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft"
    >
      <h2 id="tool-packages" className="mb-1 flex items-center gap-2 font-bold">
        <Package aria-hidden="true" className="h-5 w-5 text-teal-700" />
        موجودة ضمن باقة
      </h2>
      <p className="mb-3 text-caption font-normal text-ink-muted">
        استأجرها مع أدوات تكمّلها بسعر الباقة.
      </p>
      <ul className="space-y-2">
        {packages.map((p) => (
          <li key={p.id}>
            <Link
              to={paths.package(p.id)}
              {...prefetch(p.id)}
              className="group flex items-center gap-3 rounded-control border border-stone-line/70 px-3 py-2.5 text-ink no-underline transition hover:border-teal-300 hover:no-underline"
            >
              <span className="flex-1 font-semibold">{p.name}</span>
              {p.quantity > 1 ? (
                <span className="text-caption text-ink-muted">
                  الكمية <bdi className="ltr-nums">{p.quantity}</bdi>
                </span>
              ) : null}
              <ChevronLeft
                aria-hidden="true"
                className="h-4 w-4 text-ink-muted group-hover:text-teal-700"
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
