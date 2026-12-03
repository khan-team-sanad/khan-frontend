import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { paths } from '@/routes/routePaths';
import { useCategories, useCategoryNames, useTools } from '@/hooks/queries/useCatalog';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { formatDuration } from '@/utils/formatDuration';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { SearchBar } from '@/components/catalog/SearchBar';
import { CatalogFilters } from '@/components/catalog/CatalogFilters';
import { CatalogGrid } from '@/components/catalog/CatalogGrid';
import { Button } from '@/components/ui/Button';
import { Pagination } from '@/components/ui/Pagination';

const SEARCH_DEBOUNCE_MS = 300;

/** Positive integer page from the URL, 1 otherwise. */
function pageFrom(value) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/**
 * Catalog (P3.3, G3). The URL is the single source of truth for `q`, `categoryId` and
 * `page`, so refresh and the back button restore the view (acceptance 1). Typing replaces
 * the history entry; only the request is debounced.
 *
 * Layout: Figma S02 «نتائج البحث» (2026-12-04). Its sort menu, «الفلاتر» panel and
 * «المتاح الآن فقط» chip are not built (no such API yet), nor the «today only» notice,
 * which contradicts booking a future slot (C9).
 */
export default function ToolsPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const categoryId = params.get('categoryId') ?? '';
  const page = pageFrom(params.get('page'));
  const debouncedQ = useDebounce(q, SEARCH_DEBOUNCE_MS);
  const resultsRef = useRef(null);

  const categories = useCategories();
  const categoryNames = useCategoryNames();
  const tools = useTools({ q: debouncedQ, categoryId, page, pageSize: appConfig.pageSize });

  /** @param {Record<string, string | null>} patch  @param {{ replace?: boolean }} [opts] */
  const update = (patch, { replace = false } = {}) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([key, value]) =>
          value ? next.set(key, value) : next.delete(key),
        );
        return next;
      },
      { replace },
    );

  const onPage = (next) => {
    update({ page: next > 1 ? String(next) : null });
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const categoryName = categoryId ? categoryNames[categoryId] : null;
  const total = tools.data?.total;
  const hasFilters = Boolean(q || categoryId);

  // Under the count: what the list is narrowed by, if anything.
  const scope = [q ? `لـ «${q}»` : null, categoryName ? `في قسم ${categoryName}` : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="bg-white">
      {/* Figma S02 «نتائج البحث» (2026-12-04): one white column, 40px top, 24px between blocks. */}
      <div className="container-page flex flex-col gap-6 pb-12 pt-10">
        <div>
          <Breadcrumbs
            className="!text-sm leading-[21px]"
            items={[{ label: 'الرئيسية', to: paths.home }, { label: 'نتائج البحث' }]}
          />
          <div className="mt-6 space-y-2">
            <h1 className="text-[28px] font-bold leading-[42px] text-ink">
              الأداة المناسبة لشغلك اليوم
            </h1>
            <p className="text-[15px] font-normal leading-[23px] text-ink-muted">
              ابحث، قارن، واستأجر بالساعة أو اليوم.
            </p>
          </div>
        </div>

        <SearchBar
          value={q}
          onChange={(value) => update({ q: value || null, page: null }, { replace: true })}
          onSubmit={() =>
            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          size="results"
          submitLabel="بحث"
          placeholder="ابحث عن اسم الأداة أو المعدة (مثقب، منشار، غسالة ضغط…)"
        />

        <div aria-live="polite" className="min-h-[52px]">
          {total !== undefined ? (
            <>
              <p className="text-lg font-bold leading-[27px] text-ink">
                <bdi>{formatDuration(total, 'TOOL')}</bdi> مطابقة
              </p>
              {scope ? (
                <p className="mt-1 text-sm font-normal leading-[21px] text-ink-muted">
                  <bdi>{scope}</bdi>
                </p>
              ) : null}
            </>
          ) : null}
        </div>

        <CatalogFilters
          categories={categories.data}
          isLoading={categories.isPending}
          value={categoryId}
          onChange={(id) => update({ categoryId: id || null, page: null })}
        />

        <section ref={resultsRef} aria-label="نتائج البحث" className="scroll-mt-24 space-y-6">
          <CatalogGrid
            query={tools}
            categoryNames={categoryNames}
            empty={
              hasFilters
                ? {
                    title: q ? `لا نتائج لـ «${q}»` : 'لا أدوات في هذا القسم بعد',
                    description: 'جرّب كلمة أخرى، أو تصفّح كل الأقسام.',
                    action: (
                      <Button
                        variant="secondary"
                        onClick={() => update({ q: null, categoryId: null, page: null })}
                      >
                        عرض كل الأدوات
                      </Button>
                    ),
                  }
                : { title: 'لا أدوات معروضة بعد', description: 'عُد قريباً.' }
            }
          />

          {tools.data ? (
            <Pagination
              page={page}
              pageCount={tools.data.pageCount}
              onChange={onPage}
              className="pt-4"
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}
