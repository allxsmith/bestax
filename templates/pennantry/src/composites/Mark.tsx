/** The mark: two pennants on a pole, in the colors of money made and lost. */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <path
        d="M7 3v26"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M8.5 5H28l-7 6 7 6H8.5z" fill="var(--pennantry-made)" />
      <path d="M8.5 19H20l-4 3.5 4 3.5H8.5z" fill="var(--pennantry-lost)" />
    </svg>
  );
}
