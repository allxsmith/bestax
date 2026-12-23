/** The school's mark, a thimbleberry under its leaf, which is also the favicon. */
export function Mark({ size = 42 }: { size?: number }) {
  return <img src="/favicon.svg" alt="" width={size} height={size} />;
}
