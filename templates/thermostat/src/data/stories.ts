/** What's worth saying about a stretch of readings: its marks on the paper, and a few sentences under it. */
import type { Reading } from '../stat';
import { isSameDay, MINUTE } from '../stat/time';
import { count, shortDay, weekday, type Words } from './words';

interface Mark {
  at: Date;
  text: string;
}
interface Story {
  title: string;
  text: string;
}

const hoursOn = (list: readonly Reading[]) =>
  list.filter(({ doing }) => doing).length / 6;
/** As it's printed, so that the days of a stretch add up to its total. */
const inTenths = (hours: number) => Math.round(hours * 10) / 10;
const oneFigure = (value: number) => value.toFixed(1).replace(/\.0$/, '');

/** Each day of the list, with its readings. */
function byDay(readings: readonly Reading[]) {
  const days: Reading[][] = [];
  for (const one of readings) {
    const day = days.at(-1);
    if (day && isSameDay(day[0].at, one.at)) day.push(one);
    else days.push([one]);
  }
  return days;
}

/** Each stretch the target was set by something other than the schedule. */
function stretches(readings: readonly Reading[], by: Reading['by']) {
  const list: Reading[][] = [];
  readings.forEach((one, at) => {
    if (one.by !== by) return;
    const last = list.at(-1);
    const before = readings[at - 1];
    if (last && last.at(-1) === before && before.target === one.target)
      last.push(one);
    else list.push([one]);
  });
  return list;
}

const mean = (list: readonly Reading[]) =>
  list.reduce((sum, { outside }) => sum + outside, 0) / list.length;

export function storiesIn(
  readings: readonly Reading[],
  span: 'day' | 'week' | 'month',
  { clock, degrees, hour }: Words,
  /** Whether the last reading is the newest there is. */
  isNow: boolean
): { marks: Mark[]; stories: Story[] } {
  const last = readings[readings.length - 1];
  const coldest = readings.reduce((low, one) =>
    one.outside < low.outside ? one : low
  );
  const nameOf = (at: Date) => (span === 'month' ? shortDay(at) : weekday(at));
  const marks: Mark[] = [
    { at: coldest.at, text: `Coldest, ${degrees(coldest.outside)} out` },
  ];

  const days = byDay(readings);
  const total = days.reduce((sum, day) => sum + inTenths(hoursOn(day)), 0);
  const busiest = days.reduce((most, day) =>
    hoursOn(day) > hoursOn(most) ? day : most
  );
  const isColdest = days.every(day => mean(day) >= mean(busiest));
  const runs = readings.filter(
    ({ doing }, at) => doing && !readings[at - 1]?.doing
  ).length;
  const stories: Story[] = [
    {
      title: readings.some(({ doing }) => doing === 'cool')
        ? `It was on for ${oneFigure(total)} hours`
        : `The heat ran ${oneFigure(total)} hours`,
      text:
        span === 'day'
          ? `It came on ${count(runs, 'time')}, for about ${Math.round((hoursOn(readings) * 60) / Math.max(1, runs))} minutes at a stretch.`
          : `${nameOf(busiest[0].at)} took the most, ${oneFigure(hoursOn(busiest))} hours${isColdest ? `, on the coldest day of the ${span}` : ''}.`,
    },
  ];

  const held = stretches(readings, 'hold').filter(
    // One that was already on as the paper starts has no beginning to tell of.
    ([first]) => first !== readings[0]
  );
  for (const [first] of held)
    marks.push({ at: first.at, text: `Held at ${degrees(first.target)}` });
  const hold = held.at(-1);
  if (hold) {
    const [first] = hold;
    const end = hold[hold.length - 1];
    const there = hold.find(({ inside }) => inside >= first.target);
    const isOver = end !== last;
    stories.push({
      title: there
        ? `${nameOf(first.at)}’s hold took ${Math.round((there.at.getTime() - first.at.getTime()) / MINUTE)} minutes to get there`
        : `${nameOf(first.at)}’s hold never got there`,
      text: `You asked for ${degrees(first.target)} at ${hour(first.at)}, and it ${
        isOver
          ? `let go by itself at ${hour(new Date(end.at.getTime() + 10 * MINUTE))}`
          : isNow
            ? 'still holds'
            : `was still on as the ${span} ended`
      }.`,
    });
  } else
    stories.push({
      title: 'Nobody held a target',
      text: 'It kept to the schedule, and to nothing else.',
    });

  const gone = stretches(readings, 'away');
  for (const [first] of gone)
    marks.push({ at: first.at, text: `Away at ${degrees(first.target)}` });
  const away = gone.at(-1);
  if (away) {
    const [first] = away;
    const end = new Date(away[away.length - 1].at.getTime() + 10 * MINUTE);
    const ran = hoursOn(away);
    stories.push({
      title: isSameDay(first.at, end)
        ? `${nameOf(first.at)} you were away from ${hour(first.at)} to ${hour(end)}`
        : `You were away from ${shortDay(first.at)} to ${shortDay(end)}`,
      text: `The house drifted down toward ${degrees(first.target)} and the heat ran ${
        !ran
          ? 'not at all'
          : ran < 1
            ? `${Math.round(ran * 60)} minutes`
            : `${oneFigure(ran)} hours`
      }.`,
    });
  } else {
    const lowest = Math.min(...readings.map(({ inside }) => inside));
    stories.push({
      title: `It got down to ${degrees(coldest.outside)} outside`,
      text: `That was ${span === 'day' ? '' : `${nameOf(coldest.at)} `}at ${clock(coldest.at)}. Inside never went under ${degrees(lowest)}.`,
    });
  }
  return { marks, stories };
}
