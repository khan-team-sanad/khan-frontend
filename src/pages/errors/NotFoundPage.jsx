import { SearchX } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';

export default function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-10">
      <h1 className="sr-only">الصفحة غير موجودة</h1>
      <EmptyState
        icon={<SearchX className="h-12 w-12" />}
        title="لم نجد هذه الصفحة"
        description="ربما تغيّر الرابط أو حُذفت الصفحة."
        action={
          <Button to={paths.home} variant="secondary">
            العودة إلى الرئيسية
          </Button>
        }
      />
    </div>
  );
}
