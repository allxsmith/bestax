/** Hedgestile's mark, a stile on a hill, as in `public/favicon.svg`. */
export function Mark() {
  return (
    <svg
      viewBox="0 0 40 40"
      width="34"
      height="34"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" rx="11" fill="#26507f" />
      <path
        d="M0 29c8-7 14-8 21-4s12 3 19-3v7a11 11 0 0 1-11 11H11A11 11 0 0 1 0 29Z"
        fill="#8db0da"
      />
      <path
        d="M13 32V12M27 32V12M9 17h22M9 23h22"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M16 29h8"
        stroke="#f4803f"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
