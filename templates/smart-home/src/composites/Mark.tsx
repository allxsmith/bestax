/** Candlewren's mark: a wren in a lit window, shaped like a house. */
export const Mark = () => (
  <svg viewBox="0 0 36 36" className="mark" aria-hidden="true">
    <rect width="36" height="36" rx="10" className="mark-night" />
    <path
      d="M6 19 18 8l12 11v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"
      className="mark-lamp"
    />
    <path
      d="M12 24c0-4 3-6 6-6 2 0 3 1 4 2l4-1-3 3c0 4-3 5-6 5-4 0-5-1-5-3z"
      className="mark-night"
    />
    <circle cx="20" cy="20.6" r=".9" className="mark-lamp" />
  </svg>
);
