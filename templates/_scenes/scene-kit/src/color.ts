/**
 * Mixing colors written as `#rrggbb` or `#rgb`, so a scene can lighten a
 * wall or darken a shadow from its palette rather than naming a new color.
 */

/** A color's red, green and blue; throws for one not written in hex. */
const channels = (color: string): [number, number, number] => {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  const long = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  const parts = long ? long.slice(1) : short?.slice(1).map(c => c + c);
  if (!parts) {
    throw new Error(
      `A scene mixes its palette's colors, so each is written #rrggbb or #rgb, not ${color}`
    );
  }
  return [0, 1, 2].map(i => parseInt(parts[i], 16)) as [number, number, number];
};

const toHex = (rgb: readonly number[]): string =>
  `#${rgb
    .map(v =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;

/** `a` toward `b`, `t` of the way. */
export function mix(a: string, b: string, t: number): string {
  const from = channels(a);
  const to = channels(b);
  return toHex(from.map((v, i) => v + (to[i] - v) * t));
}

/** Lighter toward white (amount above 0) or darker toward black (below). */
export const shade = (hex: string, amount: number): string =>
  amount >= 0 ? mix(hex, '#ffffff', amount) : mix(hex, '#000000', -amount);
