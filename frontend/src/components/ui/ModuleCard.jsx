import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { cn } from '../../lib/utils';

const ACCENT_STYLES = {
  mint: 'bg-[#A8E8D0]/30 border-[#A8E8D0]/60 hover:bg-[#A8E8D0]/45',
  purple: 'bg-[#BCA7FF]/25 border-[#BCA7FF]/55 hover:bg-[#BCA7FF]/40',
  coral: 'bg-[#FFB6A8]/30 border-[#FFB6A8]/55 hover:bg-[#FFB6A8]/45',
  sky: 'bg-[#A8DFFF]/30 border-[#A8DFFF]/55 hover:bg-[#A8DFFF]/45',
  yellow: 'bg-[#F6D77A]/30 border-[#F6D77A]/55 hover:bg-[#F6D77A]/45',
};

export function ModuleCard({ to, icon: Icon, title, description, badge, actionLabel = 'Open', accent = 'mint' }) {
  return (
    <Link
      to={to}
      className={cn(
        'group rounded-3xl border p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card',
        ACCENT_STYLES[accent] || ACCENT_STYLES.mint
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          {Icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white border border-charcoal/5 shadow-2xs transition-transform duration-200 group-hover:scale-105">
              <Icon className="h-5 w-5 text-charcoal" />
            </div>
          )}
          {badge && (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-charcoal border border-charcoal/10">
              {badge}
            </span>
          )}
        </div>
        <h3 className="text-base font-bold text-charcoal">{title}</h3>
        <p className="text-xs text-charcoal/75 mt-1 leading-relaxed">{description}</p>
      </div>
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal mt-4">
        {actionLabel}
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
      </span>
    </Link>
  );
}
