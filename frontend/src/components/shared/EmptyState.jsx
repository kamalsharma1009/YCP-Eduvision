import { FolderOpen } from 'lucide-react';
import { Button } from '../ui/Button';

export function EmptyState({ icon: Icon = FolderOpen, title, description, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-charcoal/15 bg-white/70 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-stone text-charcoal mb-3">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="font-serif text-lg font-semibold text-charcoal">{title}</h3>
      {description && <p className="text-sm text-muted max-w-sm mt-1">{description}</p>}
      {actionLabel && onAction && (
        <Button onClick={onAction} className="mt-4" size="sm">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
