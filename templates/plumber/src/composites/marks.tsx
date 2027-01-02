/** Spannerwick's mark: a copper pipe's end, and a drop. */
export const Mark = () => (
  <svg viewBox="0 0 40 42" width="38" height="40" aria-hidden>
    <path
      d="M2 12h15q9 0 9 9v6"
      fill="none"
      stroke="var(--copper)"
      strokeWidth="11"
    />
    <rect x="18" y="25" width="16" height="6" rx="2" className="collar" />
    <path d="M26 32q6 9 0 9t0-9" className="water" />
  </svg>
);

/** The wheel that shuts the water off. */
export const Wheel = () => (
  <svg viewBox="0 0 150 150" className="wheel" aria-hidden>
    <rect y="60" width="150" height="32" fill="var(--copper)" />
    <rect x="46" y="52" width="58" height="48" rx="8" className="collar" />
    <g className="wheel-turns">
      <circle cx="75" cy="75" r="50" />
      {[0, 60, 120].map(angle => (
        <path key={angle} d="M27 75h96" transform={`rotate(${angle} 75 75)`} />
      ))}
    </g>
    <circle cx="75" cy="75" r="13" className="hub" />
  </svg>
);
