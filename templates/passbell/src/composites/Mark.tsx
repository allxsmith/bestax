/** Passbell's mark, the lunch dial, as in `public/favicon.svg`. */
export function Mark() {
  return (
    <svg
      className="mark"
      viewBox="0 0 40 40"
      width="38"
      height="38"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="mark-face" cx="20" cy="20" r="19" />
      <path
        className="mark-on"
        d="M20 7a13 13 0 0 1 11.3 19.5"
        strokeWidth="5"
      />
      <path
        className="mark-next"
        d="M27.5 31A13 13 0 0 1 9 27"
        strokeWidth="5"
      />
      <path
        className="mark-hand"
        d="M20 20V5"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
