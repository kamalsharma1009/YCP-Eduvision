import { cn } from '../../lib/utils';

const TONE_CLASSES = {
  mint: 'bg-[#A8E8D0]/35 border-[#A8E8D0]/60',
  purple: 'bg-[#BCA7FF]/30 border-[#BCA7FF]/55',
  coral: 'bg-[#FFB6A8]/30 border-[#FFB6A8]/55',
  sky: 'bg-[#A8DFFF]/35 border-[#A8DFFF]/60',
  yellow: 'bg-[#F6D77A]/35 border-[#F6D77A]/60',
  lime: 'bg-[#D8FF50]/45 border-[#D8FF50]/80',
  neutral: 'bg-[#F7F7FA] border-[#EAEAEA]',
};

export function StatCard({ icon: Icon, label, value, hint, tone = 'neutral', className }) {
  return (
    <div
      className={cn(
        'rounded-3xl border p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft',
        TONE_CLASSES[tone] || TONE_CLASSES.neutral,
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-charcoal/75">{label}</span>
        {Icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/85 border border-charcoal/5">
            <Icon className="h-4 w-4 text-charcoal" />
          </span>
        )}
      </div>
      <p className="text-2xl sm:text-3xl font-bold tracking-tight text-charcoal tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted mt-1">{hint}</p>}
    </div>
  );
}
