import { rng, type Severity } from '../blocks/skelderby-world';
import type { Alert } from '../scanner.ts';
import { worstFirst } from '../sift.ts';

/** A stone's place in a drawing. */
export interface Placed {
  id: string;
  x: number;
  y: number;
  r: number;
  color: string;
  turn: number;
}

/** A stone is as big as the scanner said it was bad. */
export const SIZES: Record<Severity, number> = {
  Urgent: 12,
  High: 9.5,
  Medium: 7.2,
  Low: 5.4,
};

/** Four grays, which mean nothing. They only keep the stones apart. */
export const grayOf = (number: number) =>
  `var(--siftmere-stone-${(number % 4) + 1})`;

const stoneOf = (alert: Alert) => ({
  id: alert.id,
  r: SIZES[alert.said],
  color: grayOf(Number(alert.id.replace(/\D/g, ''))),
});

/** The places on an ellipse to keep clear. */
export type Taken = { x: number; y: number; r: number }[];

/**
 * Lays stones on an ellipse with little overlap, biggest first. The same
 * alerts always land in the same places.
 */
export function layIn(
  alerts: Alert[],
  ellipse: { x: number; y: number; rx: number; ry: number },
  seed: number,
  taken: Taken = []
): Placed[] {
  const next = rng(seed);
  const laid: Placed[] = [];
  for (const alert of worstFirst(alerts)) {
    const stone = stoneOf(alert);
    let best = { x: ellipse.x, y: ellipse.y };
    let room = -Infinity;
    for (let tries = 0; tries < 46 && room <= 1.5; tries += 1) {
      const angle = next() * Math.PI * 2;
      const out = Math.sqrt(next());
      const x = ellipse.x + Math.cos(angle) * out * (ellipse.rx - stone.r - 4);
      const y =
        ellipse.y + Math.sin(angle) * out * (ellipse.ry - stone.r * 0.5);
      const gap = Math.min(
        40,
        ...[...taken, ...laid].map(
          other =>
            Math.hypot(x - other.x, (y - other.y) * 1.5) - stone.r - other.r
        )
      );
      if (gap > room) {
        room = gap;
        best = { x, y };
      }
    }
    laid.push({ ...stone, ...best, turn: next() * 40 - 20 });
  }
  // The nearer ones are drawn over the ones behind.
  return laid.sort((one, two) => one.y - two.y);
}

/** Piles every alert in a heap, wide at the foot, in an order of no meaning. */
export function heapUp(alerts: Alert[]): Placed[] {
  const next = rng(5);
  return worstFirst(alerts)
    .map(alert => ({ alert, order: next() }))
    .sort((one, two) => one.order - two.order)
    .map(({ alert }, at) => {
      const height = 1 - Math.sqrt(1 - at / alerts.length);
      return {
        ...stoneOf(alert),
        x: 260 + (next() * 2 - 1) * (1 - height) * 218,
        y: 100 - height * 84 + next() * 9,
        turn: next() * 50 - 25,
      };
    });
}
