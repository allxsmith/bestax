/** Changing a day of the schedule by its blocks: where each starts, ends and what it asks for. */
import { blockName } from './plan';
import type { Day, Step, Week } from './types';

export const DAY_END = 24 * 60;
/** Blocks start and end on a quarter of an hour. */
export const QUARTER = 15;

export interface Block {
  from: number;
  to: number;
  target: number;
}

export const blocksOf = (day: Day): (Block & { name: string })[] =>
  day.map(({ at, target }, index) => {
    const to = day[index + 1]?.at ?? DAY_END;
    return { from: at, to, target, name: blockName(at, to) };
  });

/** Two blocks side by side at one target are one block. */
const tidy = (steps: Step[]): Day =>
  steps
    .toSorted((a, b) => a.at - b.at)
    .filter((step, index, all) => step.target !== all[index - 1]?.target);

const targetAt = (day: Day, at: number) =>
  (day.findLast(step => step.at <= at) ?? day[0]).target;

/** Lays a block over a day, and takes what was under it. */
export function lay(day: Day, { from, to, target }: Block): Day {
  const after = to < DAY_END ? [{ at: to, target: targetAt(day, to) }] : [];
  return tidy([
    ...day.filter(({ at }) => at < from),
    { at: from, target },
    ...after,
    ...day.filter(({ at }) => at > to),
  ]);
}

/** Takes a block out. The one before it runs on, or the one after starts sooner. */
export function lift(day: Day, { from, to }: Pick<Block, 'from' | 'to'>): Day {
  if (day.length === 1) return day;
  const rest = day.filter(({ at }) => at !== from);
  return tidy(
    from === 0 ? rest.map(s => (s.at === to ? { ...s, at: 0 } : s)) : rest
  );
}

/** Changes a block in place: what it gives up at either end goes to its neighbor. */
export function change(day: Day, was: Block, next: Block): Day {
  // One that leaves its old hours altogether is taken out, and laid anew.
  const isNear = next.from < was.to && next.to > was.from;
  const pulled =
    isNear && next.to < was.to
      ? day.map(step => (step.at === was.to ? { ...step, at: next.to } : step))
      : day;
  return lay(
    isNear && next.from <= was.from ? pulled : lift(pulled, was),
    next
  );
}

const isSame = (a: Block, b: Block) =>
  a.from === b.from && a.to === b.to && a.target === b.target;

/** The days that have the very same block, by their place in the week. */
export const daysWith = (week: Week, block: Block) =>
  week.flatMap((day, index) =>
    blocksOf(day).some(one => isSame(one, block)) ? [index] : []
  );

/** Makes one change on each of some days: in place where the day has the block, laid over it where not. */
export const changeOn = (
  week: Week,
  days: readonly number[],
  was: Block | null,
  next: Block
): Week =>
  week.map((day, index) =>
    !days.includes(index)
      ? day
      : was && blocksOf(day).some(one => isSame(one, was))
        ? change(day, was, next)
        : lay(day, next)
  );
