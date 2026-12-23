// An alert rule's state, worked out from the figure it watches, so what the
// rule says always agrees with the figure beside it.
import { formatAge } from '../dashboard-shell';
import type { AlertRule } from './index.tsx';

const MINUTE = 60_000;

/** How far back a rule looks for when its state began, in minutes. */
const LOOK_BACK = 180;

export interface WatchOptions {
  /** The rule is broken while the figure is over this. */
  limit: number;
  /**
   * How many minutes it has to stay broken before it fires, up to three
   * hours. Until then it's pending.
   */
  hold: number;
  /** The moment to judge it at, in milliseconds. */
  at: number;
  /**
   * How the figure is written.
   * @defaultValue One decimal and a percent sign.
   */
  format?: (value: number) => string;
}

/** The state of a rule over `figure`, a function of time in milliseconds. */
export function watch(
  figure: (time: number) => number,
  {
    limit,
    hold,
    at,
    format = value => `${Math.round(value * 10) / 10}%`,
  }: WatchOptions
): Pick<AlertRule, 'state' | 'since' | 'value'> {
  const now = figure(at);
  const over = now > limit;
  // The whole minutes it has been as it is now.
  let held = 0;
  while (held < LOOK_BACK && figure(at - (held + 1) * MINUTE) > limit === over)
    held += 1;
  return {
    state: !over ? 'ok' : held >= hold ? 'firing' : 'pending',
    value: format(now),
    since:
      held === LOOK_BACK
        ? `over ${formatAge(LOOK_BACK)}`
        : formatAge(Math.max(1, held)),
  };
}

/** How many of a row's alerts are firing, each rule naming its `row`. */
export const firingIn = (
  rules: readonly { row: string; state: string }[],
  row: string
) => rules.filter(rule => rule.row === row && rule.state === 'firing').length;
