import { cn } from '../../lib/utils';

export function Card({ children, className, ...props }) {
  return (
    <div
      className={cn(
        'bg-white rounded-3xl border border-charcoal/[0.07] shadow-soft transition-shadow',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className }) {
  return <div className={cn('px-6 pt-5 pb-3', className)}>{children}</div>;
}

export function CardContent({ children, className }) {
  return <div className={cn('px-6 pb-6', className)}>{children}</div>;
}
