import type { Place, Point, Way } from './inventory.ts';

/** The ways from outside to data, one after the other. */
export type Route = Way[];

export interface Drawn {
  places: Place[];
  ways: Way[];
}

export interface Walk {
  routes: Route[];
  /** Every place that can still be reached from outside. */
  reached: ReadonlySet<string>;
  /** How many routes each way carries. One that isn't here is under water. */
  carries: ReadonlyMap<Way, number>;
}

export const isCut = (way: Way, closed: Point[]) =>
  closed.some(({ cuts }) =>
    cuts.some(({ from, to }) => from === way.from && to === way.to)
  );

/**
 * Walks the map from outside with some gates closed. Each route passes a
 * place once, and a way on from one island to the next is a route too. It follows every one there is, which suits a map people can
 * read, of some dozens of places.
 */
export function walk({ places, ways }: Drawn, closed: Point[] = []): Walk {
  const open = ways.filter(way => !isCut(way, closed));
  const data = new Set(
    places.filter(({ kind }) => kind === 'data').map(({ id }) => id)
  );
  const outside = places
    .filter(({ kind }) => kind === 'outside')
    .map(({ id }) => id);

  const routes: Route[] = [];
  const follow = (at: string, route: Route, passed: string[]) => {
    if (data.has(at)) routes.push(route);
    for (const way of open)
      if (way.from === at && !passed.includes(way.to))
        follow(way.to, [...route, way], [...passed, way.to]);
  };
  for (const id of outside) follow(id, [], [id]);

  const reached = new Set(outside);
  const carries = new Map<Way, number>();
  for (const id of reached)
    for (const way of open)
      if (way.from === id) {
        reached.add(way.to);
        carries.set(way, 0);
      }
  for (const way of routes.flat())
    carries.set(way, (carries.get(way) ?? 0) + 1);
  return { routes, reached, carries };
}

/** How many of the routes that are left a gate would cut, or is cutting. */
export function cutBy(drawn: Drawn, point: Point, closed: Point[] = []) {
  const others = closed.filter(({ id }) => id !== point.id);
  return (
    walk(drawn, others).routes.length -
    walk(drawn, [...others, point]).routes.length
  );
}

export interface Step {
  point: Point;
  /** The ways in before it's closed, and after. */
  before: number;
  after: number;
}

/** Closes the gate that cuts the most of what's left, until none cuts any. */
export function inOrder(drawn: Drawn, points: Point[]): Step[] {
  const steps: Step[] = [];
  let left = points;
  for (;;) {
    const closed = steps.map(({ point }) => point);
    const [best] = left
      .map(point => ({ point, cut: cutBy(drawn, point, closed) }))
      .sort(
        (one, two) => two.cut - one.cut || one.point.hours - two.point.hours
      );
    if (!best?.cut) return steps;
    const before = walk(drawn, closed).routes.length;
    steps.push({ point: best.point, before, after: before - best.cut });
    left = left.filter(point => point !== best.point);
  }
}

export const endOf = (route: Route) => route.at(-1)!.to;
