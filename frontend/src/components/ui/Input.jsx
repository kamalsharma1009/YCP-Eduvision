import { cn } from '../../lib/utils';

export function Input({ className, label, error, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-charcoal/80">{label}</label>}
      <input
        className={cn(
          'w-full h-10 rounded-xl border border-charcoal/15 bg-white px-3.5 text-sm text-charcoal placeholder:text-muted/60 focus:border-charcoal/40 focus:outline-none focus:ring-2 focus:ring-charcoal/10 transition',
          error && 'border-red-400 focus:ring-red-200',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Textarea({ className, label, error, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-charcoal/80">{label}</label>}
      <textarea
        className={cn(
          'w-full rounded-xl border border-charcoal/15 bg-white p-3.5 text-sm text-charcoal placeholder:text-muted/60 focus:border-charcoal/40 focus:outline-none focus:ring-2 focus:ring-charcoal/10 transition',
          error && 'border-red-400 focus:ring-red-200',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function Select({ className, label, error, children, ...props }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-charcoal/80">{label}</label>}
      <select
        className={cn(
          'w-full h-10 rounded-xl border border-charcoal/15 bg-white px-3 text-sm text-charcoal focus:border-charcoal/40 focus:outline-none focus:ring-2 focus:ring-charcoal/10 transition',
          error && 'border-red-400 focus:ring-red-200',
          className
        )}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
