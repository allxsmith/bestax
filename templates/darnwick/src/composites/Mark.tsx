/** Darnwick's mark: a patch of cloth with a needle through it. */
export const Mark = () => (
  <svg width="38" height="38" viewBox="0 0 38 38" aria-hidden="true">
    <rect width="38" height="38" rx="5" fill="var(--darnwick-thread)" />
    <path
      d="M8 12h22M8 19h22M8 26h22"
      stroke="var(--darnwick-on-thread)"
      strokeWidth="2.6"
      strokeDasharray="6 3.2"
      opacity=".7"
    />
    <path
      d="M30 7L9 31"
      stroke="var(--darnwick-late)"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path
      d="M28.3 9l-2.2 2.5"
      stroke="var(--darnwick-on-thread)"
      strokeWidth="1.3"
    />
  </svg>
);
