import { Link } from 'react-router-dom';
import { paths } from '@/routes/routePaths';
import { usePrefetchTool } from '@/hooks/queries/usePrefetch';
import { formatDuration } from '@/utils/formatDuration';
import { formatNumber } from '@/utils/formatPrice';
import { cn } from '@/utils/cn';
import { SmartImage } from '@/components/common/media/SmartImage';

/**
 * The tools that make up a package (P3.7, Figma S05 «الأدوات المشمولة» 2026-12-04): a soft
 * card with the count in the title, then one row per tool: its picture, its name (linking to
 * its page) and the quantity in the package, rows split by thin lines.
 *
 * Figma also shows a one-line description and «متوفر اليوم» per tool; the package payload
 * carries neither, so they are left out.
 *
 * @param {{ tools: { id: string|number, name: string, quantity: number, imageUrl: string|null }[], className?: string }} props
 */
export function PackageContents({ tools, className }) {
  const prefetch = usePrefetchTool();
  return (
    <section
      aria-labelledby="package-contents"
      className={cn('rounded-card border border-teal-300/50 bg-stone/60 p-6', className)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="package-contents" className="text-2xl font-bold leading-[34px] text-ink">
          الأدوات المشمولة ({formatDuration(tools.length, 'TOOL')})
        </h2>
        <p className="text-xs font-bold text-teal-700">لا يمكن إزالة أداة منفردة</p>
      </div>

      <ul className="mt-4 divide-y divide-stone-line">
        {tools.map((tool) => (
          <li key={tool.id} className="flex items-center gap-4 py-4 last:pb-0">
            <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-control border border-stone-line bg-white">
              <SmartImage src={tool.imageUrl} alt="" className="h-full w-full" />
            </span>
            <Link
              to={paths.tool(tool.id)}
              {...prefetch(tool.id)}
              className="min-w-0 flex-1 text-lg font-bold leading-[26px] text-ink no-underline hover:text-teal-700 hover:no-underline"
            >
              {tool.name}
            </Link>
            <span className="shrink-0 rounded-full border border-teal-300/50 bg-stone px-2.5 py-0.5 text-xs font-medium text-ink">
              الكمية: <bdi>{formatNumber(tool.quantity)}</bdi>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
