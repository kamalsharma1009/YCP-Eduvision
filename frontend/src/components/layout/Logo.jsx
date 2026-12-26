export function Logo({ compact = false, showTagline = false }) {
  if (compact) {
    return (
      <div className="inline-flex items-center justify-center select-none">
        <img
          src="/logo-mark.png"
          alt="YCP EduVision"
          className="h-10 w-10 rounded-2xl object-cover shadow-soft border border-charcoal/10"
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
        className="h-10 w-10 rounded-2xl object-cover shadow-soft border border-charcoal/10 shrink-0"
      />
      <div className="leading-tight">
        <span className="font-serif text-lg font-semibold tracking-tight text-charcoal whitespace-nowrap">
          YCP-<span className="font-normal">EduVision</span>
        </span>
      </div>
    </div>
  );
}
