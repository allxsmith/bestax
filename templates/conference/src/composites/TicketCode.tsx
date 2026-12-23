/**
 * A square code drawn from a ticket's number: the same number always draws
 * the same squares. It stands in for the code a ticketing service would
 * print, and no scanner reads it. Drawn for this template, in the page's
 * own text color on its own background.
 */
export function TicketCode({
  value,
  size = 112,
}: {
  value: string;
  size?: number;
}) {
  const N = 21;
  // A small seeded stream, so the pattern depends only on the number.
  let seed = [...value].reduce(
    (sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 233280,
    7
  );
  const next = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const corner = (x: number, y: number): boolean | null => {
    for (const [cx, cy] of [
      [0, 0],
      [14, 0],
      [0, 14],
    ]) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx < 0 || dx > 6 || dy < 0 || dy > 6) continue;
      return (
        dx === 0 ||
        dy === 0 ||
        dx === 6 ||
        dy === 6 ||
        (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4)
      );
    }
    return null;
  };
  const squares: string[] = [];
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const fixed = corner(x, y);
      const on = fixed === null ? next() > 0.52 : fixed;
      if (on) squares.push(`M${x} ${y}h1v1h-1z`);
    }
  return (
    <svg
      viewBox="-2 -2 25 25"
      width={size}
      height={size}
      role="img"
      aria-label={`The code for ticket ${value}`}
    >
      <rect x="-2" y="-2" width="25" height="25" rx="1.5" fill="#fff" />
      <path d={squares.join('')} fill="#14161a" />
    </svg>
  );
}
