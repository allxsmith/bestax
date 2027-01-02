/** Fobwick's mark: a small mobile of three pieces. */
export const Mark = () => (
  <svg
    className="mark"
    width="42"
    height="42"
    viewBox="0 0 42 42"
    aria-hidden="true"
  >
    <path d="M21 0V7M5 13Q21 3 37 11M5 13V19M37 11V23M21 7V17" />
    <circle className="is-red" cx="8" cy="27" r="8" />
    <path className="is-blue" d="M37 21L42 35Q34 39 28 34Z" />
    <path
      className="is-yellow"
      d="M21 16Q27 20 25 26Q21 29 17 25Q16 19 21 16Z"
    />
  </svg>
);
