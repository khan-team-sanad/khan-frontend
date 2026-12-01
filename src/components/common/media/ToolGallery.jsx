import { useState } from 'react';
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatNumber } from '@/utils/formatPrice';
import { Modal } from '@/components/ui/Modal';
import { SmartImage } from './SmartImage';

/**
 * Tool photos (P3.4): primary first (the mapper orders them), thumbnails, previous/next,
 * and a larger view in a dialog. Every control is a button, so it works by keyboard.
 *
 * @param {{ images: { id: string|number, url: string }[], name: string }} props
 */
export function ToolGallery({ images, name }) {
  const [index, setIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const count = images.length;
  const current = images[index] ?? null;
  const many = count > 1;

  const go = (next) => setIndex((next + count) % count);
  const position = many ? `صورة ${formatNumber(index + 1)} من ${formatNumber(count)}` : '';

  return (
    <section aria-label={`صور ${name}`} className="space-y-3">
      <div className="relative overflow-hidden rounded-card border border-stone-line/70 bg-white shadow-soft">
        <SmartImage
          src={current?.url}
          alt={many ? `${name}، ${position}` : name}
          eager
          className="aspect-[4/3]"
        />
        {current ? (
          <button
            type="button"
            onClick={() => setViewerOpen(true)}
            className="absolute end-3 top-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-ink shadow-soft backdrop-blur transition hover:bg-white"
            aria-label="تكبير الصورة"
          >
            <Expand aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : null}
        {many ? (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              className="absolute start-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-soft backdrop-blur transition hover:bg-white"
              aria-label="الصورة السابقة"
            >
              <ChevronRight aria-hidden="true" className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              className="absolute end-3 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-soft backdrop-blur transition hover:bg-white"
              aria-label="الصورة التالية"
            >
              <ChevronLeft aria-hidden="true" className="h-6 w-6" />
            </button>
            <span className="ltr-nums absolute bottom-3 start-3 rounded-full bg-ink/75 px-3 py-1 text-caption text-white">
              {formatNumber(index + 1)} / {formatNumber(count)}
            </span>
          </>
        ) : null}
      </div>

      {many ? (
        <ul className="scrollbar-none flex gap-3 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <li key={img.id} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`عرض الصورة ${formatNumber(i + 1)}`}
                aria-current={i === index ? 'true' : undefined}
                className={cn(
                  'block overflow-hidden rounded-control border-2 transition',
                  i === index
                    ? 'border-teal-700 shadow-soft'
                    : 'border-transparent opacity-70 hover:opacity-100',
                )}
              >
                <SmartImage src={img.url} alt="" className="h-16 w-20 sm:h-20 sm:w-24" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <Modal open={viewerOpen} onClose={() => setViewerOpen(false)} title={name} size="xl">
        <SmartImage
          src={current?.url}
          alt={many ? `${name}، ${position}` : name}
          className="aspect-[4/3] rounded-control"
          fit="contain"
        />
      </Modal>
    </section>
  );
}
