/** The sentences the pages share. */
import { low, s, team, words, type TeamId } from '../blocks/skelderby-world';
import type { Hours } from './plan';

/** "seven hours", and figures above twelve. */
export const hoursInWords = (count: number) =>
  `${low(count)} ${s(count, 'hour')}`;

/** "Three fixes run late", "Everything gets done in time". */
export function lateInWords(count: number, { still = false } = {}) {
  if (count === 0) return 'Everything gets done in time';
  const verb = count === 1 ? 'runs' : 'run';
  return `${words(count)} ${s(count, 'fix', 'fixes')} ${still ? 'still ' : ''}${verb} late`;
}

const list = (parts: string[]) =>
  parts.length < 2
    ? (parts[0] ?? '')
    : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;

/** "Ports lends seven. Payments gets seven." Nothing when nothing moved. */
export function movedInWords(hours: Hours, usual: Hours) {
  const moves = (Object.keys(usual) as TeamId[])
    .map(id => ({ name: team(id).name, by: hours[id] - usual[id] }))
    .filter(move => move.by !== 0);
  const say = (verb: string, some: typeof moves) =>
    some.length === 0
      ? []
      : [
          `${list(
            some.map(
              (move, place) =>
                `${move.name} ${place === 0 ? `${verb} ` : ''}${low(Math.abs(move.by))}`
            )
          )}.`,
        ];
  const given = moves.filter(move => move.by < 0);
  const got = moves.filter(move => move.by > 0);
  const evens =
    given.reduce((all, move) => all + move.by, 0) +
      got.reduce((all, move) => all + move.by, 0) ===
    0;
  return [
    ...say(evens ? 'lends' : 'gives up', given),
    ...say('gets', got),
  ].join(' ');
}
