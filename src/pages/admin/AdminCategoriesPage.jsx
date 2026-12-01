import { useState } from 'react';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  useAdminCategories,
  useDeleteCategory,
  useSaveCategory,
} from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { formatNumber } from '@/utils/formatPrice';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { DataTable } from '@/components/admin/DataTable';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';

function CategoryDialog({ category, onClose }) {
  const save = useSaveCategory();
  const [name, setName] = useState(category?.name ?? '');
  const [description, setDescription] = useState(category?.description ?? '');
  const fields = save.error?.fields ?? {};
  return (
    <Modal
      open
      onClose={onClose}
      title={category ? `تعديل ${category.name}` : 'قسم جديد'}
      size="sm"
    >
      <form
        noValidate
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(
            {
              id: category?.id,
              body: { name: name.trim(), description: description.trim() || null },
            },
            {
              onSuccess: () => {
                toast.success('حُفظ القسم');
                onClose();
              },
            },
          );
        }}
      >
        <Input
          label="الاسم"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={fields.name}
        />
        <Textarea
          label="الوصف"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {save.error && !Object.keys(fields).length ? (
          <FormAlert>{save.error.message}</FormAlert>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>
            تراجع
          </Button>
          <Button type="submit" variant="secondary" loading={save.isPending}>
            حفظ
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/** Catalog categories (P7.5). A category with tools cannot be deleted. */
export default function AdminCategoriesPage() {
  const query = useAdminCategories();
  const remove = useDeleteCategory();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  return (
    <div>
      <AdminPageHeader
        title="الأقسام"
        actions={
          <Button
            onClick={() => setEditing({})}
            startIcon={<Plus aria-hidden="true" className="h-5 w-5" />}
          >
            قسم جديد
          </Button>
        }
      />
      <DataTable
        query={query}
        rows={query.data}
        minWidth={640}
        caption="الأقسام"
        empty={{ icon: <FolderTree className="h-9 w-9" />, title: 'لا أقسام بعد' }}
        columns={[
          {
            key: 'name',
            header: 'القسم',
            cell: (c) => <span className="font-bold">{c.name}</span>,
          },
          {
            key: 'desc',
            header: 'الوصف',
            cell: (c) => (
              <span className="text-caption font-normal text-ink-muted">
                {c.description ?? '—'}
              </span>
            ),
          },
          {
            key: 'count',
            header: 'الأدوات',
            cell: (c) => (
              <span className="ltr-nums font-semibold">{formatNumber(c.toolCount)}</span>
            ),
          },
          {
            key: 'actions',
            header: '',
            className: 'w-40',
            cell: (c) => (
              <div className="flex justify-end gap-1">
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => setEditing(c)}
                  startIcon={<Pencil aria-hidden="true" className="h-4 w-4" />}
                >
                  تعديل
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    remove.reset();
                    setDeleting(c);
                  }}
                  aria-label={`حذف ${c.name}`}
                  className="rounded-full p-2 text-status-danger hover:bg-status-dangerBg"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            ),
          },
        ]}
      />
      {editing ? (
        <CategoryDialog
          key={editing.id ?? 'new'}
          category={editing.id ? editing : null}
          onClose={() => setEditing(null)}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          open
          onClose={() => setDeleting(null)}
          onConfirm={() =>
            remove.mutate(deleting.id, {
              onSuccess: () => {
                toast.success('حُذف القسم');
                setDeleting(null);
              },
            })
          }
          title={`حذف قسم ${deleting.name}؟`}
          description="القسم الذي فيه أدوات لا يُحذف."
          confirmLabel="حذف"
          tone="danger"
          loading={remove.isPending}
          error={remove.error}
        />
      ) : null}
    </div>
  );
}
