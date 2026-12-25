import { cn } from '../../lib/utils';

const badgeStyles = {
  default: 'bg-stone text-charcoal border-charcoal/10',
  mint: 'bg-mint text-charcoal border-sage/60',
  lavender: 'bg-lavender text-charcoal border-purple-200',
  peach: 'bg-peach text-charcoal border-orange-200',
  butter: 'bg-butter text-charcoal border-amber-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-red-50 text-red-700 border-red-200',
};

export function Badge({ children, variant = 'default', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        badgeStyles[variant] || badgeStyles.default,
        className
      )}
    >
      {children}
    </span>
  );
}
