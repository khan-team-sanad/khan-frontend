import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import { paths } from '@/routes/routePaths';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';

/**
 * Printable tool card (P7.10, G5): the QR opens /tools/:id/safety straight on the video,
 * without signing in (م-20). Printing hides everything but the card (`.print-area`).
 *
 * @param {{ toolId: any, toolName: string }} props
 */
export function QrLabel({ toolId, toolName }) {
  const url = `${window.location.origin}${paths.toolSafety(toolId)}`;
  return (
    <div className="space-y-4">
      <div className="print-area mx-auto flex w-[300px] flex-col items-center gap-3 rounded-card border-2 border-ink bg-white p-5 text-center">
        <Logo variant="mark" className="h-10 text-ink" />
        <p className="text-heading">{toolName}</p>
        <QRCodeSVG
          value={url}
          size={180}
          level="M"
          marginSize={1}
          title={`فيديو الاستخدام الآمن: ${toolName}`}
        />
        <p className="text-caption">امسح الرمز لمشاهدة فيديو الاستخدام الآمن</p>
        <p className="ltr-nums break-all text-[10px] text-ink-muted">{url}</p>
      </div>
      <div className="flex justify-center">
        <Button
          variant="quiet"
          onClick={() => window.print()}
          startIcon={<Printer aria-hidden="true" className="h-4 w-4" />}
        >
          طباعة البطاقة
        </Button>
      </div>
    </div>
  );
}
