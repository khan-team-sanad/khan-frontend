import { statusStyle } from '@/constants/statusStyles';
import { Badge } from '@/components/ui/Badge';

/**
 * Status chip from the single colour map (§4.3). Always shows the Arabic word.
 * @param {{ domain: 'booking' | 'unit' | 'damage' | 'techRequest' | 'earning' | 'payment', value: string, className?: string }} props
 */
export function StatusBadge({ domain, value, className }) {
  const { label, tone } = statusStyle(domain, value);
  return (
    <Badge tone={tone} className={className}>
      {label}
    </Badge>
  );
}
