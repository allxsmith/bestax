/**
 * What an app keeps in the visit beside what the team itself does, such as a
 * call someone planned. It's shared and saved with the rest, and the script's
 * `rules` say what may be kept and what comes of it.
 */
import type { KeptThing, TeamScript } from './types';
import type { VisitorMark } from './view';

/** A thing as the script's rules take it, or nothing if they refuse it. */
export function thingIn(
  script: TeamScript,
  { who, at }: Pick<VisitorMark, 'who' | 'at'>,
  kept: VisitorMark['kept']
): KeptThing | undefined {
  // What comes back from a browser's storage may be anything, and another
  // window says for itself whose it is.
  if (!kept || typeof kept.key !== 'string' || !Number.isFinite(at)) return;
  if (!script.people.some(({ id }) => id === who)) return;
  const thing = {
    key: kept.key,
    value: kept.value,
    who,
    at: script.start + at,
  };
  return script.rules?.accepts(thing) ? thing : undefined;
}

/** Everything kept that the rules take, in the order it was kept. */
export const keptIn = (
  script: TeamScript,
  marks: readonly VisitorMark[]
): KeptThing[] =>
  [...marks]
    .sort(
      (a, b) =>
        a.at - b.at ||
        (Number(a.nth) || 0) - (Number(b.nth) || 0) ||
        (a.key < b.key ? -1 : 1)
    )
    .flatMap(mark => (mark.isOn && thingIn(script, mark, mark.kept)) || []);
