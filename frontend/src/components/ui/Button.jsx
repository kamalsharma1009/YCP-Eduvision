import { cn } from '../../lib/utils';

const variants = {
  primary: 'bg-charcoal text-ivory hover:bg-charcoal/90 shadow-soft',
  secondary: 'bg-stone text-charcoal hover:bg-stone/80 border border-charcoal/10',
  mint: 'bg-mint text-charcoal hover:bg-sage/70 border border-charcoal/10',
  lavender: 'bg-lavender text-charcoal hover:bg-lavender/80 border border-charcoal/10',
  outline: 'bg-white text-charcoal border border-charcoal/15 hover:bg-stone/60',
  ghost: 'text-charcoal hover:bg-stone/70',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const sizes = {
  sm: 'h-8 px-3 text-xs rounded-xl',
  md: 'h-10 px-4 text-sm rounded-xl',
  lg: 'h-11 px-6 text-sm rounded-2xl',
  icon: 'h-10 w-10 rounded-xl',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-charcoal/20 disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99]',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
