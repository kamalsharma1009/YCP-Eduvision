import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Button } from './Button';

export function Dialog({ open, onClose, title, description, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 !mt-0 flex items-center justify-center bg-charcoal/40 backdrop-blur-xs p-4">
      <div
        className={`w-full ${maxWidth} rounded-3xl bg-white border border-charcoal/10 shadow-card p-6 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            {title && <h3 className="font-serif text-xl font-semibold text-charcoal">{title}</h3>}
            {description && <p className="text-sm text-muted mt-1">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-muted hover:bg-stone hover:text-charcoal transition"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Action',
  description = 'Are you sure you want to proceed?',
  confirmText = 'Confirm',
  variant = 'danger',
  loading = false,
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} description={description} maxWidth="max-w-md">
      <div className="flex justify-end gap-2 mt-6">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={variant} onClick={onConfirm} disabled={loading}>
          {loading ? 'Processing...' : confirmText}
        </Button>
      </div>
    </Dialog>
  );
}
