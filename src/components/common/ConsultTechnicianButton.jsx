import { MessageCircle, Phone } from 'lucide-react';
import { useConfigPublic } from '@/hooks/queries/useCatalog';
import { useMediaQuery } from '@/hooks/ui/useMediaQuery';
import { telLink, whatsappLink } from '@/utils/contactLinks';
import { cn } from '@/utils/cn';
import { buttonClasses } from '@/components/ui/Button';

/** Touch devices call; others open WhatsApp (P3 acceptance 4). */
export const TOUCH_QUERY = '(pointer: coarse)';

/**
 * «اسأل فنّي» (C7, P3.6). The number: the tool's own `consultPhone` if the server sends one,
 * otherwise the general number from /config/public (OQ-08). Hidden when neither exists.
 * On a phone the main link is `tel:`, on a computer `wa.me`; the other channel stays
 * available as a small secondary link.
 *
 * @param {{ phone?: string | null, topic?: string, variant?: 'secondary' | 'quiet' | 'onDark', className?: string }} props
 *   `topic` prefills the WhatsApp message (e.g. the tool name).
 */
export function ConsultTechnicianButton({ phone, topic, variant = 'secondary', className }) {
  const config = useConfigPublic();
  const isTouch = useMediaQuery(TOUCH_QUERY);
  const number = phone || config.data?.consultPhone || null;
  if (!number) return null;

  const message = topic ? `مرحباً، عندي سؤال عن: ${topic}` : 'مرحباً، عندي سؤال عن أداة.';
  const call = telLink(number);
  const chat = whatsappLink(number, message);
  const primary = isTouch
    ? { href: call, label: 'اسأل فنّي', icon: Phone, external: false }
    : { href: chat, label: 'اسأل فنّي', icon: MessageCircle, external: true };
  const alternate = isTouch
    ? { href: chat, label: 'أو راسله على واتساب', external: true }
    : { href: call, label: 'أو اتصل به', external: false };
  const Icon = primary.icon;
  const onDark = variant === 'onDark';

  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2', className)}>
      <a
        href={primary.href}
        {...(primary.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className={buttonClasses({
          variant: onDark ? 'quiet' : variant,
          size: 'lg',
          className: 'no-underline hover:no-underline',
        })}
        data-channel={isTouch ? 'tel' : 'whatsapp'}
      >
        <Icon aria-hidden="true" className="h-5 w-5" />
        <span>{primary.label}</span>
      </a>
      <a
        href={alternate.href}
        {...(alternate.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className={cn('text-caption', onDark ? 'text-teal-300' : 'text-teal-700')}
      >
        {alternate.label} <bdi className="ltr-nums">{number}</bdi>
      </a>
    </div>
  );
}
