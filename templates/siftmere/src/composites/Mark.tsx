/** Siftmere's mark: a sieve from above, with one stone on it. */
export const Mark = () => (
  <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill="var(--siftmere-wood-2)" />
    <circle cx="20" cy="20" r="14.5" fill="var(--siftmere-mesh)" />
    <path
      d="M9 15h22M6.5 20h27M9 25h22M15 8v24M20 6v28M25 8v24"
      stroke="var(--siftmere-wire)"
      strokeWidth="1.4"
    />
    <ellipse
      cx="21"
      cy="21"
      rx="7.5"
      ry="5.6"
      fill="var(--siftmere-few)"
      transform="rotate(-14 21 21)"
    />
  </svg>
);
