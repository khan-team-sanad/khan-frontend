import { useEffect, useId, useRef, useState } from 'react';
import { Camera, CheckCircle2, ImagePlus, Loader2, RotateCcw } from 'lucide-react';
import { appConfig } from '@/config/appConfig';
import { compressImage } from '@/utils/compressImage';
import { cn } from '@/utils/cn';

const previewUrl = (file) =>
  typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : '';

/**
 * Take or pick a photo, compress it and preview it (C69). The file itself goes to the
 * parent, which sends it with the operation (the backend takes photos in the handover and
 * return requests, not through a separate upload).
 *
 * @param {{ label: string, value: { file: File, url: string } | null, onChange: (photo: { file: File, url: string } | null) => void, error?: string, required?: boolean }} props
 */
export function PhotoCapture({ label, value, onChange, error, required = true }) {
  const id = useId();
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState(null);
  const url = value?.url;
  // Release the preview when it is replaced or the form closes.
  useEffect(() => () => url && URL.revokeObjectURL?.(url), [url]);

  const onFile = async (file) => {
    if (!file) return;
    setLocalError(null);
    if (!appConfig.images.acceptedTypes.includes(file.type)) {
      setLocalError('اختر صورة JPG أو PNG أو WebP.');
      return;
    }
    setBusy(true);
    try {
      const small = await compressImage(file);
      onChange({ file: small, url: previewUrl(small) });
    } catch {
      setLocalError('تعذّر تجهيز الصورة. جرّب صورة أخرى.');
    } finally {
      setBusy(false);
    }
  };

  const message = localError ?? error;

  return (
    <div className="space-y-1.5">
      <span className="block text-caption text-ink">
        {label}
        {required ? (
          <span className="ms-1 text-status-danger" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ms-1 font-normal text-ink-muted">(اختياري)</span>
        )}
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
          {value.url ? (
            <img src={value.url} alt={label} className="h-16 w-20 rounded-control object-cover" />
          ) : null}
          <span className="flex flex-1 items-center gap-1.5 text-caption text-status-available">
            <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            الصورة جاهزة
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
          disabled={busy}
          aria-describedby={message ? `${id}-error` : undefined}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-control border-2 border-dashed px-4 py-5 font-semibold transition',
            message
              ? 'border-status-danger/50 bg-status-dangerBg/40 text-status-danger'
              : 'border-stone-line bg-stone/40 text-teal-700 hover:border-teal-300 hover:bg-teal-50/60',
          )}
        >
          {busy ? (
            <>
              <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
              جارٍ تجهيز الصورة…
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
