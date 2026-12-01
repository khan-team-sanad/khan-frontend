import { useCountdown } from '@/hooks/ui/useCountdown';
import { formatClock } from '@/utils/formatDuration';
import { Button } from '@/components/ui/Button';

/**
 * "Resend code" with a wait timer (P2.4, G11). `availableAt` is an ISO time on the server clock,
 * taken from the server's retryAfterSeconds when it sends one (OQ-03).
 *
 * @param {{ availableAt: string | null, onResend: () => void, sending?: boolean }} props
 */
export function ResendCode({ availableAt, onResend, sending }) {
  const { remainingMs, active } = useCountdown(availableAt);
  if (active) {
    return (
      <p className="text-caption font-normal text-ink-muted">
        يمكنك طلب كود جديد بعد{' '}
        <span className="font-bold ltr-nums">{formatClock(remainingMs)}</span>
      </p>
    );
  }
  return (
    <Button variant="link" onClick={onResend} loading={sending} loadingText="جارٍ الإرسال…">
      إعادة إرسال الكود
    </Button>
  );
}
