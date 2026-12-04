import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatClock } from '@/utils/formatDuration';
import { useCountdown } from '@/hooks/ui/useCountdown';

const LAST_MINUTE_MS = 60_000;
const RING_R = 15;
const RING_C = 2 * Math.PI * RING_R;

/** A ring that empties as the window runs out (`share` from 1 to 0). */
function RingTimer({ share }) {
  return (
    <svg viewBox="0 0 36 36" aria-hidden="true" className="h-9 w-9 shrink-0 -rotate-90">
      <circle cx="18" cy="18" r={RING_R} fill="none" strokeWidth="4" className="stroke-teal-50" />
      <circle
        cx="18"
        cy="18"
        r={RING_R}
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={RING_C}
        strokeDashoffset={RING_C * (1 - share)}
        className="stroke-teal-700 transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
      />
    </svg>
  );
}

/**
 * Visible countdown to a server-provided deadline (R12). The screen-reader live
 * region speaks only at the last minute and at expiry (§5.6), not every second.
 *
 * @param {{
 *   until: string | null | undefined,
 *   from?: string | null,
 *   label: string,
 *   expiredText?: string,
 *   lastMinuteText?: string,
 *   onExpire?: () => void,
 *   className?: string,
 * }} props
 *   `from`: when the window opened (server time). With it, a ring shows the share left.
 */
export function Countdown({
  until,
  from,
  label,
  expiredText = 'انتهت المهلة',
  lastMinuteText = 'بقيت دقيقة واحدة',
  onExpire,
  className,
}) {
  const { remainingMs, expired } = useCountdown(until, { onExpire });
  const [announcement, setAnnouncement] = useState('');
  const announcedLastMinute = useRef(false);

  useEffect(() => {
    if (expired) {
      setAnnouncement(expiredText);
    } else if (remainingMs > 0 && remainingMs <= LAST_MINUTE_MS && !announcedLastMinute.current) {
      announcedLastMinute.current = true;
      setAnnouncement(lastMinuteText);
    }
  }, [expired, remainingMs, expiredText, lastMinuteText]);

  const total = from && until ? Date.parse(until) - Date.parse(from) : 0;
  const share = total > 0 ? Math.min(1, Math.max(0, remainingMs / total)) : null;

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      {share !== null && !expired ? (
        <RingTimer share={share} />
      ) : (
        <Timer aria-hidden="true" className="h-5 w-5 text-teal-700" />
      )}
      {expired ? (
        <span className="text-ink-muted">{expiredText}</span>
      ) : (
        <span>
          <span className="text-ink-muted">{label} </span>
          {/* Hidden from AT: the value changes every second. */}
          <time aria-hidden="true" className="font-bold ltr-nums">
            {formatClock(remainingMs)}
          </time>
        </span>
      )}
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
}
