import { Link } from 'react-router-dom';
import { ArrowLeft, Wrench } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { formatNumber } from '@/utils/formatPrice';

/**
 * The tools that make up a package (P3.7), each linking to its own page.
 * @param {{ tools: { id: string|number, name: string }[] }} props
 */
export function PackageContents({ tools }) {
  return (
    <section aria-labelledby="package-contents" className="space-y-4">
      <h2 id="package-contents" className="text-heading">
        ماذا في الباقة؟
      </h2>
      <ol className="grid gap-3 sm:grid-cols-2">
        {tools.map((tool, i) => (
          <li key={tool.id}>
            <Link
              to={paths.tool(tool.id)}
              className="group flex items-center gap-4 rounded-card border border-stone-line/70 bg-white p-4 text-ink no-underline shadow-soft transition hover:border-teal-300 hover:no-underline"
            >
              <span
                aria-hidden="true"
                className="arch-soft flex h-14 w-12 shrink-0 items-end justify-center bg-teal-50 pb-2 text-teal-700"
              >
                <Wrench className="h-5 w-5" />
              </span>
              <span className="flex-1">
                <span className="block text-caption text-ink-muted">
                  الأداة {formatNumber(i + 1)}
                </span>
                <span className="block font-bold group-hover:text-teal-700">{tool.name}</span>
              </span>
              <ArrowLeft
                aria-hidden="true"
                className="h-5 w-5 text-ink-muted transition-transform group-hover:-translate-x-1 group-hover:text-teal-700"
              />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
