import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { cn } from '@/utils/cn';
import { formatClock } from '@/utils/formatDuration';
import { useCountdown } from '@/hooks/ui/useCountdown';

const LAST_MINUTE_MS = 60_000;

/**
 * Visible countdown to a server-provided deadline (R12). The screen-reader live
 * region speaks only at the last minute and at expiry (§5.6), not every second.
 *
 * @param {{
 *   until: string | null | undefined,
 *   label: string,
 *   expiredText?: string,
 *   lastMinuteText?: string,
 *   onExpire?: () => void,
 *   className?: string,
 * }} props
 */
export function Countdown({
  until,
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

  return (
    <div className={cn('inline-flex items-center gap-2', className)}>
      <Timer aria-hidden="true" className="h-5 w-5 text-teal-700" />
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
