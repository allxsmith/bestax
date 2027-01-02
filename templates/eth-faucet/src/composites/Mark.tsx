/** Tricklewell's mark, a tap with a drop under it, drawn for this template. */
export const Mark = () => (
  <svg viewBox="0 0 40 40" className="mark" aria-hidden="true">
    <path
      d="M5 9H20Q31 9 31 20V22"
      fill="none"
      stroke="var(--copper)"
      strokeWidth="8"
    />
    <g fill="var(--copper-dark)">
      <rect x="3" y="3" width="6" height="12" rx="2" />
      <rect x="24.5" y="20" width="13" height="5" rx="1.5" />
    </g>
    <path d="M31 27Q36.5 34 31 38Q25.5 34 31 27Z" fill="var(--water)" />
  </svg>
);
