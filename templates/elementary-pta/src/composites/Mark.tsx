/** The school's mark, which the PTA shares, and the favicon. */
export function Mark({ size = 42 }: { size?: number }) {
  return <img src="/favicon.svg" alt="" width={size} height={size} />;
}
