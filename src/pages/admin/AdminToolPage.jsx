import { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ImagePlus,
  Images,
  Plus,
  QrCode,
  SearchX,
  Star,
  Trash2,
  Upload,
  Video,
  Wrench,
  UserRound,
} from 'lucide-react';
import { ERROR_CODE } from '@/api/errors';
import { STATUS_DOMAIN } from '@/constants/statusStyles';
import { paths } from '@/routes/routePaths';
import {
  useAdminTool,
  useDeleteTool,
  useSaveTool,
  useToolImages,
  useUploadSafetyVideo,
} from '@/hooks/queries/useAdminManage';
import { toast } from '@/store/uiStore';
import { compressImage } from '@/utils/compressImage';
import { cn } from '@/utils/cn';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import { QrLabel } from '@/components/admin/QrLabel';
import { ToolForm } from '@/components/admin/ToolForm';
import { UnitDialog } from '@/components/admin/UnitDialog';
import { FormAlert } from '@/components/common/FormAlert';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';

function Section({ title, icon: Icon, action, children }) {
  return (
    <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold">
          <Icon aria-hidden="true" className="h-5 w-5 text-teal-700" />
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

const MAX_IMAGES_PER_UPLOAD = 5;

function ImagesManager({ tool }) {
  const input = useRef(null);
  const { upload, setPrimary, remove } = useToolImages();
  const busy = upload.isPending || setPrimary.isPending || remove.isPending;
  const error = upload.error ?? setPrimary.error ?? remove.error;

  const onFiles = async (list) => {
    const picked = Array.from(list ?? []).slice(0, MAX_IMAGES_PER_UPLOAD);
    if (!picked.length) return;
    try {
      const files = await Promise.all(picked.map((f) => compressImage(f)));
      upload.mutate(
        { toolId: tool.id, files },
        { onSuccess: () => toast.success(files.length > 1 ? 'أُضيفت الصور' : 'أُضيفت الصورة') },
      );
    } catch {
      toast.error('اختر صور JPG أو PNG أو WebP.');
    }
  };

  return (
    <Section
      title="الصور"
      icon={Images}
      action={
        <>
          <input
            ref={input}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="إضافة صور للأداة"
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <Button
            variant="quiet"
            size="sm"
            loading={upload.isPending}
            onClick={() => input.current?.click()}
            startIcon={<ImagePlus aria-hidden="true" className="h-4 w-4" />}
          >
            إضافة صور
          </Button>
        </>
      }
    >
      {tool.images.length ? (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {tool.images.map((img) => (
            <li
              key={img.id}
              className={cn(
                'group relative overflow-hidden rounded-control border-2',
                img.isPrimary ? 'border-teal-700' : 'border-stone-line',
              )}
            >
              <img src={img.url} alt="" className="aspect-[4/3] w-full object-cover" />
              {img.isPrimary ? (
                <span className="absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-teal-700 px-2 py-0.5 text-caption text-white">
                  <Star aria-hidden="true" className="h-3 w-3" />
                  الأساسية
                </span>
              ) : null}
              <div className="flex justify-between gap-1 border-t border-stone-line bg-white p-1.5">
                {!img.isPrimary ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setPrimary.mutate(img.id)}
                    className="rounded px-2 py-1 text-caption text-teal-700 hover:bg-teal-50"
                  >
                    اجعلها الأساسية
                  </button>
                ) : (
                  <span />
                )}
                {!img.isPrimary ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => remove.mutate(img.id)}
                    aria-label="حذف الصورة"
                    className="rounded p-1 text-status-danger hover:bg-status-dangerBg"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-control border border-dashed border-stone-line p-6 text-center text-caption font-normal text-ink-muted">
          لا صور بعد. الصورة الأساسية تظهر في الكتالوج.
        </p>
      )}
      <p className="mt-3 text-caption font-normal text-ink-muted">
        حتى 5 صور في كل مرة. لحذف الصورة الأساسية اجعل صورة أخرى أساسية أولاً.
      </p>
      {error ? <FormAlert className="mt-3">{error.message}</FormAlert> : null}
    </Section>
  );
}

const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
const VIDEO_MAX_BYTES = 50 * 1024 * 1024;

/** Safety video (G4, G5): an uploaded file on the backend, replacing the previous one. */
function SafetyVideoManager({ tool }) {
  const input = useRef(null);
  const upload = useUploadSafetyVideo(tool.id);

  const onFile = (file) => {
    if (!file) return;
    if (!VIDEO_TYPES.includes(file.type)) {
      toast.error('اختر فيديو MP4 أو WebM أو MOV.');
      return;
    }
    if (file.size > VIDEO_MAX_BYTES) {
      toast.error('الفيديو 50 ميغابايت على الأكثر.');
      return;
    }
    upload.mutate(file, { onSuccess: () => toast.success('رُفع فيديو الاستخدام الآمن') });
  };

  return (
    <Section
      title="فيديو الاستخدام الآمن"
      icon={Video}
      action={
        <>
          <input
            ref={input}
            type="file"
            accept={VIDEO_TYPES.join(',')}
            className="sr-only"
            aria-label="رفع فيديو الاستخدام الآمن"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <Button
            variant="quiet"
            size="sm"
            loading={upload.isPending}
            loadingText="جارٍ الرفع…"
            onClick={() => input.current?.click()}
            startIcon={<Upload aria-hidden="true" className="h-4 w-4" />}
          >
            {tool.safetyVideoUrl ? 'استبدال الفيديو' : 'رفع فيديو'}
          </Button>
        </>
      }
    >
      {tool.safetyVideoUrl ? (
        <video
          src={tool.safetyVideoUrl}
          controls
          preload="metadata"
          className="aspect-video w-full rounded-control bg-ink"
        >
          <track kind="captions" />
        </video>
      ) : (
        <p className="rounded-control border border-dashed border-stone-line p-6 text-center text-caption font-normal text-ink-muted">
          لا فيديو بعد. MP4 أو WebM أو MOV، حتى 50 ميغابايت.
        </p>
      )}
      {upload.error ? <FormAlert className="mt-3">{upload.error.message}</FormAlert> : null}
    </Section>
  );
}

function UnitsSection({ tool }) {
  const units = { data: tool.units };
  const [editing, setEditing] = useState(null);
  return (
    <Section
      title="القطع"
      icon={Wrench}
      action={
        <Button
          variant="quiet"
          size="sm"
          onClick={() => setEditing({})}
          startIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
        >
          قطعة جديدة
        </Button>
      }
    >
      {!units.data.length ? (
        <p className="rounded-control border border-dashed border-stone-line p-6 text-center text-caption font-normal text-ink-muted">
          لا قطع بعد: الأداة لا تُحجز دون قطعة.
        </p>
      ) : (
        <ul className="divide-y divide-stone-line/60">
          {units.data.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="ltr-nums min-w-20 font-extrabold">{u.code}</span>
              <StatusBadge domain={STATUS_DOMAIN.UNIT} value={u.status} />
              <span className="flex-1 text-caption font-normal text-ink-muted">
                {u.ownerId
                  ? `${u.ownerName ?? 'مالك'} · ${u.ownerCommissionRate ?? '—'}%`
                  : 'الشركة'}
              </span>
              <Button variant="quiet" size="sm" onClick={() => setEditing(u)}>
                تعديل
              </Button>
            </li>
          ))}
        </ul>
      )}
      {editing ? (
        <UnitDialog
          key={editing.id ?? 'new'}
          toolId={tool.id}
          unit={editing.id ? editing : null}
          open
          onClose={() => setEditing(null)}
        />
      ) : null}
    </Section>
  );
}

/** One tool model (P7.1, P7.2, P7.3, P7.10): its form, photos, units and QR label. */
export default function AdminToolPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const query = useAdminTool(id);
  const save = useSaveTool(id);
  const remove = useDeleteTool();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (query.isPending) {
    return (
      <div role="status" aria-busy="true" className="space-y-4">
        <span className="sr-only">جارٍ التحميل…</span>
        <Skeleton className="h-12 w-72" />
        <Skeleton className="h-96 rounded-card" />
      </div>
    );
  }
  if (query.isError) {
    return query.error?.code === ERROR_CODE.NOT_FOUND ? (
      <EmptyState
        icon={<SearchX className="h-9 w-9" />}
        title="لم نجد هذه الأداة"
        action={
          <Button to={paths.adminTools} variant="secondary">
            كل الأدوات
          </Button>
        }
      />
    ) : (
      <ErrorState error={query.error} onRetry={() => query.refetch()} />
    );
  }
  const tool = query.data;

  return (
    <div>
      <AdminPageHeader
        breadcrumbs={[{ label: 'الأدوات والقطع', to: paths.adminTools }, { label: tool.name }]}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {tool.name}
            {tool.isActive ? (
              <Badge tone="available">مفعّلة</Badge>
            ) : (
              <Badge tone="neutral">غير مفعّلة</Badge>
            )}
            {tool.ownerId ? (
              <Badge tone="rented" icon={<UserRound className="h-3.5 w-3.5" />}>
                أداة مالك
              </Badge>
            ) : null}
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button to={paths.tool(tool.id)} variant="quiet" size="sm">
              صفحتها في الكتالوج
            </Button>
            <Button
              variant="quiet"
              size="sm"
              className="text-status-danger hover:border-status-danger/40 hover:bg-status-dangerBg"
              startIcon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
              onClick={() => setConfirmDelete(true)}
            >
              حذف الأداة
            </Button>
          </div>
        }
      />
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <section className="rounded-card border border-stone-line/70 bg-white p-5 shadow-soft">
            <h2 className="mb-4 font-bold">بيانات الموديل</h2>
            <ToolForm
              key={tool.updatedAt}
              initial={tool}
              saving={save.isPending}
              error={save.error}
              onSubmit={(body) =>
                save.mutate(body, { onSuccess: () => toast.success('حُفظت الأداة') })
              }
            />
          </section>
          <ImagesManager tool={tool} />
          <SafetyVideoManager tool={tool} />
          <UnitsSection tool={tool} />
        </div>
        <aside className="xl:sticky xl:top-24">
          <Section title="بطاقة QR" icon={QrCode}>
            <QrLabel
              toolId={tool.id}
              toolName={tool.name}
              hasVideo={Boolean(tool.safetyVideoUrl)}
            />
          </Section>
        </aside>
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => !remove.isPending && setConfirmDelete(false)}
        title="حذف الأداة؟"
        description="تُحذف الأداة وقطعها وصورها نهائياً. إن وُجدت حجوزات سابقة لن يُسمح بالحذف—عطّلها من الكتالوج بدل ذلك."
        size="sm"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="quiet"
              disabled={remove.isPending}
              onClick={() => setConfirmDelete(false)}
            >
              إلغاء
            </Button>
            <Button
              variant="quiet"
              loading={remove.isPending}
              loadingText="جارٍ الحذف…"
              className="border-status-danger bg-status-danger text-white hover:border-status-danger hover:bg-status-danger hover:brightness-95"
              startIcon={<Trash2 aria-hidden="true" className="h-4 w-4" />}
              onClick={() =>
                remove.mutate(tool.id, {
                  onSuccess: () => {
                    toast.success('حُذفت الأداة');
                    setConfirmDelete(false);
                    navigate(paths.adminTools);
                  },
                  onError: (err) => {
                    toast.error(err?.message ?? 'تعذّر حذف الأداة');
                  },
                })
              }
            >
              حذف نهائي
            </Button>
          </div>
        }
      />
    </div>
  );
}
