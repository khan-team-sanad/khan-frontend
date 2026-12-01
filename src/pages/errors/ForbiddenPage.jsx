import { ShieldX } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function ForbiddenPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <h1 className="sr-only">لا تملك صلاحية الوصول</h1>
      <EmptyState
        icon={<ShieldX className="h-12 w-12" />}
        title="لا تملك صلاحية الوصول إلى هذه الصفحة"
        description="هذه الصفحة مخصصة لدور آخر في المنصة."
        action={
          <Button to={paths.home} variant="secondary">
            العودة إلى الرئيسية
          </Button>
        }
      />
    </div>
  );
}
