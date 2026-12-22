// jsdom has no path geometry, so these tests give it one that reads a path
// of straight lines: the numbers in `d` are its corners, in pairs, and a
// length along it is walked from the first corner round to the first again.

type Corner = [number, number];

const corners = (d: string): Corner[] => {
  const numbers = (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const out: Corner[] = [];
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    out.push([numbers[i], numbers[i + 1]]);
  }
  return out;
};

const sides = (points: Corner[]) =>
  points.map((from, index) => {
    const to = points[(index + 1) % points.length];
    return { from, to, length: Math.hypot(to[0] - from[0], to[1] - from[1]) };
  });

interface Measured {
  getTotalLength?: () => number;
  getPointAtLength?: (distance: number) => { x: number; y: number };
}

/** Gives every SVG element the two methods, and returns what takes them away. */
export function installPathGeometry(): () => void {
  const proto = SVGElement.prototype as SVGElement & Measured;
  proto.getTotalLength = function getTotalLength(this: SVGElement) {
    return sides(corners(this.getAttribute('d') ?? '')).reduce(
      (sum, side) => sum + side.length,
      0
    );
  };
  proto.getPointAtLength = function getPointAtLength(
    this: SVGElement,
    distance: number
  ) {
    let left = distance;
    const all = sides(corners(this.getAttribute('d') ?? ''));
    for (const side of all) {
      if (left <= side.length && side.length > 0) {
        const share = left / side.length;
        return {
          x: side.from[0] + (side.to[0] - side.from[0]) * share,
          y: side.from[1] + (side.to[1] - side.from[1]) * share,
        };
      }
      left -= side.length;
    }
    const [x, y] = all[0]?.from ?? [0, 0];
    return { x, y };
  };
  return () => {
    delete proto.getTotalLength;
    delete proto.getPointAtLength;
  };
}
