/** Fennelgate's mark, a gate with a leaf over it, drawn for this template. */
export const Mark = () => (
  <svg viewBox="0 0 32 32" className="mark" aria-hidden="true">
    <rect className="mark-wall" x="3" y="8" width="26" height="21" rx="7" />
    <path className="mark-gate" d="M12 29V20a4 4 0 0 1 8 0V29Z" />
    <path
      className="mark-leaf"
      d="M16 12C16 7 19 3.500 23.500 2.500C24 7.500 21 11.500 16 12Z"
    />
  </svg>
);
