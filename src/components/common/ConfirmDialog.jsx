import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FormAlert } from './FormAlert';

/**
 * Asks before an irreversible action. The server's error, if any, is shown inside the
 * dialog, at the place of the action (R10).
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   onConfirm: () => void,
 *   title: string,
 *   description?: string,
 *   confirmLabel: string,
 *   cancelLabel?: string,
 *   tone?: 'danger' | 'default',
 *   loading?: boolean,
 *   error?: { message?: string } | null,
 *   children?: React.ReactNode,
 * }} props
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = 'تراجع',
  tone = 'default',
  loading = false,
  error,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant="secondary"
            onClick={onConfirm}
            loading={loading}
            className={tone === 'danger' ? 'bg-status-danger hover:bg-status-danger/90' : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {children}
      {error ? <FormAlert className="mt-3">{error.message}</FormAlert> : null}
    </Modal>
  );
}
