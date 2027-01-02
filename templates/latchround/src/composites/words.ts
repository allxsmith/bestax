import { low, md, words } from '../blocks/skelderby-world';
import { reached, total } from '../reach.ts';
import type { Finding, Key, Room, Scan } from '../scanner.ts';

const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

/** Things as a sentence lists them: `a customer sign-in and a test card`. */
export const listed = (items: string[]) => list.format(items);

/** A sentence's first word, as it reads further in. */
export const lower = (text: string) => text[0]!.toLowerCase() + text.slice(1);

/** What each scan went without, as `No staff sign-in, out of time`. */
export const without = (keys: Key[]) =>
  keys.map(({ missing }, at) => (at ? lower(missing) : missing)).join(', ');

/** The plan's headline: how many pages a scan misses with the keys you gave it. */
export function headline(
  rooms: Room[],
  keys: Key[],
  given: string[],
  tried: string[]
) {
  const all = total(rooms);
  const missed = all - reached(rooms, tried);
  if (!given.length)
    return missed
      ? `Last night’s scan never reached ${missed} of ${all} pages`
      : `Last night’s scan reached all ${all} pages we know of`;
  const key = keys.find(({ id }) => id === given[0])!;
  const them =
    given.length === 1
      ? lower(key.give)
      : given.length === keys.length
        ? `all ${low(given.length)}`
        : `those ${low(given.length)}`;
  return missed
    ? `With ${them}, it would miss ${missed} of ${all}`
    : `With ${them}, it would reach every page we know of`;
}

/** What the last look at a finding said, in a few words. */
export function standing(finding: Finding, scans: Scan[], look?: Scan) {
  if (!look) return 'Never looked at again';
  if (look !== scans[0]) return `Not looked at since ${md(look.on)}`;
  return look.saw.includes(finding.id)
    ? 'Still there last night'
    : 'Not seen last night';
}

/** How many things, as a heading starts with it. */
export const starting = (count: number, one: string, many = `${one}s`) =>
  `${words(count)} ${count === 1 ? one : many}`;
