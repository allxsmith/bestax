/** Brasspeg's mark, a key on its peg, as in `public/favicon.svg`. */
export function Mark() {
  return (
    <svg
      viewBox="0 0 40 40"
      width="34"
      height="34"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="40" height="40" rx="10" fill="#571b23" />
      <path
        d="M7 11h26"
        stroke="#e7bd66"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="20" cy="11" r="3.5" fill="#e7bd66" />
      <path
        d="M20 13.5a6 6 0 0 1 2.2 11.6V34h-4.4v-2.2h-2.6v-2.4h2.6v-4.3A6 6 0 0 1 20 13.5Zm0 3.4a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z"
        fill="#f4d484"
      />
    </svg>
  );
}
