export function Logo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-charcoal text-ivory shadow-soft">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M6 9.5C6 7.84315 7.34315 6.5 9 6.5H14.5C15.3284 6.5 16 7.17157 16 8V24.5C14.8 23.4 13.1 22.8 11.2 22.8H9C7.34315 22.8 6 21.4569 6 19.8V9.5Z"
            fill="#DDF3E9"
          />
          <path
            d="M26 9.5C26 7.84315 24.6569 6.5 23 6.5H17.5C16.6716 6.5 16 7.17157 16 8V24.5C17.2 23.4 18.9 22.8 20.8 22.8H23C24.6569 22.8 26 21.4569 26 19.8V9.5Z"
            fill="#E8E1FA"
          />
          <circle cx="16" cy="12" r="2.6" fill="#F8E4DD" />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="font-serif text-lg font-semibold tracking-tight text-charcoal">
            YCP <span className="font-normal">EduVision</span>
          </span>
        </div>
      )}
    </div>
  );
}
