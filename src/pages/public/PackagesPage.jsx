import { useSearchParams } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { appConfig } from '@/config/appConfig';
import { paths } from '@/routes/routePaths';
import { usePackages } from '@/hooks/queries/useCatalog';
import { PageHeader } from '@/components/common/PageHeader';
import { PackageCard, PackageCardSkeleton } from '@/components/packages/PackageCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Reveal } from '@/components/ui/Reveal';
import { cn } from '@/utils/cn';

function pageFrom(value) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Packages list (P3.7), with its loading, empty and error states (R8). */
export default function PackagesPage() {
  const [params, setParams] = useSearchParams();
  const page = pageFrom(params.get('page'));
  const query = usePackages({ page, pageSize: appConfig.pageSize });

  const onPage = (next) => {
    setParams(next > 1 ? { page: String(next) } : {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  let body;
  if (query.isPending) {
    body = (
      <div role="status" aria-busy="true" className="grid gap-6 lg:grid-cols-2">
        <span className="sr-only">جارٍ تحميل الباقات…</span>
        {[0, 1, 2, 3].map((i) => (
          <PackageCardSkeleton key={i} />
        ))}
      </div>
    );
  } else if (query.isError) {
    body = (
      <ErrorState
        title="تعذّر تحميل الباقات"
        error={query.error}
        onRetry={() => query.refetch()}
        retrying={query.isFetching}
      />
    );
  } else if (!query.data.items.length) {
    body = (
      <EmptyState
        icon={<Layers className="h-9 w-9" />}
        title="لا باقات معروضة بعد"
        description="تصفّح الأدوات المفردة حتى تُضاف الباقات."
      />
    );
  } else {
    body = (
      <>
        <ul className={cn('grid gap-6 lg:grid-cols-2', query.isPlaceholderData && 'opacity-60')}>
          {query.data.items.map((pkg, i) => (
            <Reveal as="li" key={pkg.id} delay={Math.min(i, 5) * 0.05} className="flex">
              <PackageCard pkg={pkg} className="w-full" />
            </Reveal>
          ))}
        </ul>
        <Pagination
          page={page}
          pageCount={query.data.pageCount}
          onChange={onPage}
          className="pt-8"
        />
      </>
    );
  }

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: 'الرئيسية', to: paths.home }, { label: 'الباقات' }]}
        eyebrow="الباقات"
        title="باقات لمهام كاملة"
        lead="أدوات تُستعمل معاً لمهمة واحدة، بسعر واحد للباقة بالساعة أو باليوم."
      />
      <div className="container-page py-8 sm:py-10">{body}</div>
    </>
  );
}
