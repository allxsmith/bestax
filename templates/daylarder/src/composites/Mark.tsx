/** The mark: half a sun over two shelves. It keeps its colors in either scheme. */
export function Mark() {
  return (
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#132238" />
      <path d="M8 17a8 8 0 0 1 16 0z" fill="#f0b43c" />
      <path
        d="M6 20.5h20M9 25h14"
        stroke="#eef3f9"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
