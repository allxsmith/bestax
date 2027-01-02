/** Tollstamp's mark: a passport with a check on its cover. */
export const Mark = () => (
  <svg width="32" height="38" viewBox="0 0 32 38" aria-hidden="true">
    <rect x="1" y="1" width="30" height="36" rx="4" fill="var(--toll-cover)" />
    <g fill="none" stroke="var(--toll-gold)" strokeWidth="1.7">
      <circle cx="16" cy="16" r="7.5" />
      <path
        d="M12.5 16L15 18.5L19.8 13.5M9 30H23"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);
