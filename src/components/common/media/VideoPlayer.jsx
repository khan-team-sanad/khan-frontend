import { cn } from '@/utils/cn';

/** YouTube id from the common URL shapes, or null. */
export function youTubeId(url) {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtu.be') return u.pathname.slice(1) || null;
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      if (u.pathname === '/watch') return u.searchParams.get('v');
      const match = u.pathname.match(/^\/(embed|shorts)\/([^/?]+)/);
      return match ? match[2] : null;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Plays the safety video (G4, G5). Supports a direct file (mp4/webm) or a YouTube link,
 * embedded without tracking cookies. 16:9, rounded, never autoplays.
 *
 * @param {{ url: string, title: string, className?: string }} props
 */
export function VideoPlayer({ url, title, className }) {
  const ytId = youTubeId(url);
  return (
    <div
      className={cn(
        'relative aspect-video w-full overflow-hidden rounded-card bg-ink shadow-lift',
        className,
      )}
    >
      {ytId ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?rel=0`}
          title={title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          loading="lazy"
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <video
          src={url}
          controls
          preload="metadata"
          playsInline
          aria-label={title}
          className="absolute inset-0 h-full w-full"
        >
          <track kind="captions" />
        </video>
      )}
    </div>
  );
}
