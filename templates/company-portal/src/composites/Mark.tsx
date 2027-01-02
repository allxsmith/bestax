/** Glazewick's mark: four tiles that meet in a star. */
export function Mark({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`mark ${className}`} aria-hidden="true">
      <rect width="19" height="19" rx="3" fill="#6b2a5b" />
      <rect x="21" width="19" height="19" rx="3" fill="#8cc7a5" />
      <rect y="21" width="19" height="19" rx="3" fill="#e9a83a" />
      <rect x="21" y="21" width="19" height="19" rx="3" fill="#3f6fb5" />
      <path
        d="M19 9.5A9.5 9.5 0 0 1 9.5 19M30.5 19A9.5 9.5 0 0 1 21 9.5M9.5 21A9.5 9.5 0 0 1 19 30.5M21 30.5A9.5 9.5 0 0 1 30.5 21"
        stroke="#ffffff"
        strokeWidth="2.4"
        fill="none"
      />
    </svg>
  );
}
