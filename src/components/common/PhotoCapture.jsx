import { useId, useRef, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Loader2, RotateCcw } from 'lucide-react';
import { appConfig } from '@/config/appConfig';
import { useUploadMedia } from '@/hooks/mutations/useAdminMutations';
import { cn } from '@/utils/cn';

/**
 * Take or pick a photo, compress it, preview it and upload it (C69). Reports the uploaded
 * media to the parent; the photo is required by the server for every handover and return
 * line, so the parent blocks confirmation until each line has one.
 *
 * @param {{ label: string, value: { id: any, url: string } | null, onChange: (media: { id: any, url: string } | null) => void, error?: string }} props
 */
export function PhotoCapture({ label, value, onChange, error }) {
  const id = useId();
  const inputRef = useRef(null);
  const upload = useUploadMedia();
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState(null);

  const onFile = async (file) => {
    if (!file) return;
    setLocalError(null);
    if (!appConfig.images.acceptedTypes.includes(file.type)) {
      setLocalError('اختر صورة JPG أو PNG أو WebP.');
      return;
    }
    setProgress(0);
    upload.mutate(
      { file, onProgress: setProgress },
      {
        onSuccess: (media) => onChange(media),
        onError: (e) => setLocalError(e.message || 'تعذّر رفع الصورة.'),
      },
    );
  };

  const message = localError ?? error;

  return (
    <div className="space-y-1.5">
      <span className="block text-caption text-ink">
        {label}
        <span className="ms-1 text-status-danger" aria-hidden="true">
          *
        </span>
      </span>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={appConfig.images.acceptedTypes.join(',')}
        capture="environment"
        className="sr-only"
        aria-label={label}
        onChange={(e) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {value ? (
        <div className="flex items-center gap-3 rounded-control border border-status-available/30 bg-status-availableBg/50 p-2">
          <img src={value.url} alt={label} className="h-16 w-20 rounded-control object-cover" />
          <span className="flex flex-1 items-center gap-1.5 text-caption text-status-available">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            رُفعت الصورة
          </span>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-caption text-teal-700 hover:bg-white"
          >
            <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            استبدال
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
          aria-describedby={message ? `${id}-error` : undefined}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-control border-2 border-dashed px-4 py-5 font-semibold transition',
            message
              ? 'border-status-danger/50 bg-status-dangerBg/40 text-status-danger'
              : 'border-stone-line bg-stone/40 text-teal-700 hover:border-teal-300 hover:bg-teal-50/60',
          )}
        >
          {upload.isPending ? (
            <>
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
              جارٍ الرفع… <span className="ltr-nums">{progress}%</span>
            </>
          ) : (
            <>
              <Camera aria-hidden="true" className="h-5 w-5" />
              التقط صورة
              <ImagePlus aria-hidden="true" className="h-4 w-4 opacity-60" />
            </>
          )}
        </button>
      )}
      {message ? (
        <p id={`${id}-error`} role="alert" className="text-caption text-status-danger">
          {message}
        </p>
      ) : null}
    </div>
  );
}
