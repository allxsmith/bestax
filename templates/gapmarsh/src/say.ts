import { low, s, words } from './blocks/skelderby-world';
import type { Place, Point } from './inventory.ts';
import type { Walk } from './walk.ts';

const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

/** Names as a sentence lists them: `Payments and Bookings`. */
export const listed = (names: string[]) => list.format(names);

/** A name inside a sentence, with "the" before it: `the Boat network` is `the boat network`. */
export const inText = ({ name }: Place) =>
  `the ${name[0]!.toLowerCase()}${name.slice(1)}`;

/** The map's headline: how many ways in, and how many are gone. */
export function headline(asItIs: Walk, asTried: Walk, closed: Point[]) {
  const all = asItIs.routes.length;
  const left = asTried.routes.length;
  if (!left) return 'No way in to the data';
  if (!closed.length) return `${all} ${s(all, 'way')} in to the data`;
  return `${words(closed.length)} ${s(closed.length, 'gate')} closed, ${all - left} of ${all} ${s(all, 'way')} in gone`;
}

/** The line under it: what can still be reached. */
export function underline(places: Place[], asTried: Walk, closed: Point[]) {
  const { routes, reached, carries } = asTried;
  const left = routes.length;
  if (left && !closed.length)
    return 'Each starts at a door anyone outside can try. Close a gate and see which ones go under.';
  if (left) {
    const data = places.filter(({ kind }) => kind === 'data');
    const safe = data.filter(({ id }) => !reached.has(id));
    return `${left} ${s(left, 'way')} left. ${
      safe.length
        ? `${listed(safe.map(({ name }) => name))} can’t be reached.`
        : `All ${low(data.length)} islands can still be reached.`
    }`;
  }
  const gone = 'Every way to the data is under water.';
  const doors = [...carries.keys()].filter(({ from }) =>
    places.some(({ id, kind }) => id === from && kind === 'outside')
  ).length;
  if (!doors) return `${gone} So is every door outside.`;
  const inside = places.filter(
    ({ id, kind }) => kind === 'inside' && reached.has(id)
  );
  return `${gone} ${words(doors)} ${s(doors, 'door')} outside ${s(doors, 'is', 'are')} still open, but ${s(doors, 'it leads', 'they lead')} no further${
    inside.length ? ` than ${listed(inside.map(inText))}` : ''
  }.`;
}
