import { useState, type KeyboardEvent } from 'react';
import { Block, Flex, Paragraph } from '@allxsmith/bestax-bulma';
import { formatDay, type CheckDay } from '../data/uptime.ts';

/** How tall a day's bar is, so a bad one stands out without its color too. */
const HEIGHTS = { success: '100%', warning: '70%', danger: '40%' };

const inWords = ({ time, broken, level }: CheckDay) => {
  const date = formatDay(time);
  const minutes = Math.max(0.1, Math.round(broken * 10) / 10);
  const how =
    level === 'success'
      ? 'no failures'
      : `${minutes.toLocaleString('en-US')} minutes failed${level === 'danger' ? ', a bad day' : ''}`;
  return `${date[0].toUpperCase()}${date.slice(1)}: ${how}`;
};

/** How the days went, all told. */
const allTold = (days: CheckDay[]) => {
  const count = (level: CheckDay['level']) =>
    days.filter(day => day.level === level).length;
  const some = count('warning');
  const bad = count('danger');
  const words = [
    bad > 0 && `${bad} bad ${bad === 1 ? 'day' : 'days'}`,
    some > 0 && `${some} ${some === 1 ? 'day' : 'days'} with some failures`,
  ].filter(Boolean);
  return words.length > 0 ? words.join(', ') : 'No failures';
};

/**
 * A bar for each day, shorter and in another color the worse it went. The
 * line under them says how a day went while it's pointed at or has the
 * focus. Tab reaches the bars once, and the arrow keys, Home and End move
 * between the days.
 */
export function DayBars({ days, name }: { days: CheckDay[]; name: string }) {
  const last = days.length - 1;
  // Days by their time, since a phone shows fewer of them and a new one
  // moves the rest along.
  const [stop, setStop] = useState<number>();
  const [pointed, setPointed] = useState<number>();
  const [focused, setFocused] = useState<number>();
  const placeOf = (time?: number) => days.findIndex(day => day.time === time);
  const reached = placeOf(stop) === -1 ? last : placeOf(stop);
  const day = days[placeOf(pointed)] ?? days[placeOf(focused)];

  const move = (event: KeyboardEvent<HTMLButtonElement>, from: number) => {
    const to = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      Home: 0,
      End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const bar = event.currentTarget.parentElement?.children[to];
    if (bar instanceof HTMLElement) bar.focus();
  };

  return (
    <Block mb="0" flexGrow="1">
      <Flex
        role="toolbar"
        aria-label={`${name}, day by day`}
        alignItems="flex-end"
        style={{ gap: '2px', height: '1.75rem' }}
        onMouseLeave={() => setPointed(undefined)}
      >
        {days.map((each, k) => (
          <button
            key={each.time}
            type="button"
            tabIndex={k === reached ? 0 : -1}
            aria-label={inWords(each)}
            onMouseEnter={() => setPointed(each.time)}
            onClick={event => event.currentTarget.focus()}
            onFocus={() => {
              setStop(each.time);
              setFocused(each.time);
              setPointed(undefined);
            }}
            onBlur={() => setFocused(undefined)}
            onKeyDown={event => move(event, k)}
            style={{
              flex: 1,
              minWidth: 0,
              height: HEIGHTS[each.level],
              padding: 0,
              // Nothing to see until a browser forces its own colors, which
              // takes the fill away and draws this.
              border: '1px solid transparent',
              borderRadius: 'var(--bulma-radius-small)',
              backgroundColor: `var(--bulma-${each.level})`,
              cursor: 'pointer',
            }}
          />
        ))}
      </Flex>
      <Paragraph textSize="7" textColor="grey" mb="0" mt="1">
        {day ? inWords(day) : allTold(days)}
      </Paragraph>
    </Block>
  );
}
