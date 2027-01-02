/** Thawmark's mark: a pen's red line rising across ruled paper. */
export const Mark = () => (
  <svg viewBox="0 0 36 36" className="mark" aria-hidden="true">
    <rect width="36" height="36" rx="4" className="mark-ground" />
    <path d="M6 10h24M6 18h24M6 26h24M12 5v26M20 5v26" className="mark-rules" />
    <path d="M5 25c4 0 5-3 8-3s3 2 6 2 4-12 9-13" className="mark-line" />
    <circle cx="29" cy="11" r="3" className="mark-pen" />
  </svg>
);
