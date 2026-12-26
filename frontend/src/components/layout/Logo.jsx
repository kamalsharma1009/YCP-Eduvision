export function Logo({ compact = false, showTagline = false, dark = false }) {
  if (compact) {
    return (
      <div className="inline-flex items-center justify-center select-none">
        <img
          src="/logo-mark.png"
          alt="YCP EduVision"
          className="h-10 w-10 rounded-2xl object-cover shadow-soft border border-white/15"
        />
      </div>
    );
  }

  if (showTagline) {
    return (
      <div className="inline-flex items-center select-none">
        <img
          src="/logo-full.png"
          alt="YCP EduVision — Learn • Practice • Grow"
          className="h-12 w-auto rounded-2xl object-cover shadow-soft border border-charcoal/10"
        />
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/logo-mark.png"
        alt="YCP EduVision"
        className="h-9 w-9 rounded-xl object-cover shadow-soft border border-white/15 shrink-0"
      />
      <div className="leading-tight">
        <span
          className={`font-serif text-base font-semibold tracking-tight whitespace-nowrap ${
            dark ? 'text-white' : 'text-charcoal'
          }`}
        >
          YCP-<span className="font-normal">EduVision</span>
        </span>
      </div>
    </div>
  );
}
