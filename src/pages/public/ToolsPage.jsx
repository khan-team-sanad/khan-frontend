import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { appConfig } from '@/config/appConfig';
import { paths } from '@/routes/routePaths';
import { useCategories, useCategoryNames, useTools } from '@/hooks/queries/useCatalog';
import { useDebounce } from '@/hooks/ui/useDebounce';
import { formatDuration } from '@/utils/formatDuration';
import { PageHeader } from '@/components/common/PageHeader';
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

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'الرئيسية', to: paths.home }, { label: 'الأدوات' }]}
        eyebrow="الكتالوج"
        title={categoryName ?? 'كل الأدوات'}
        lead="ابحث بالاسم أو اختر قسماً. الأسعار بالساعة وباليوم، والتوافر يُفحص حين تختار موعدك."
      >
        <SearchBar
          value={q}
          onChange={(value) => update({ q: value || null, page: null }, { replace: true })}
          className="max-w-2xl"
        />
        <CatalogFilters
          categories={categories.data}
          isLoading={categories.isPending}
          value={categoryId}
          onChange={(id) => update({ categoryId: id || null, page: null })}
        />
      </PageHeader>

      <section
        ref={resultsRef}
        aria-label="نتائج البحث"
        className="container-page scroll-mt-24 space-y-6 py-8 sm:py-10"
      >
        <p className="text-ink-muted" aria-live="polite">
          {total !== undefined ? (
            <>
              <bdi className="font-bold text-ink">{formatDuration(total, 'TOOL')}</bdi>
              {q ? (
                <>
                  {' '}
                  لـ «<bdi>{q}</bdi>»
                </>
              ) : null}
            </>
          ) : (
            ' '
          )}
        </p>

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
    </>
  );
}
