import type { ReactNode } from 'react';
import { Span, useLocale } from '@allxsmith/bestax-bulma';
import { say, sayDays } from './dates';

export type EventColor =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

export interface EventItem {
  id: string;
  title: string;
  /** The day it's on, or the first of them, `2026-12-17`. */
  date?: string;
  /** The last day it runs, for one longer than a day. */
  end?: string;
  /** When, in the page's own words: "6:00 PM", "8:00 to 3:30". */
  time?: string;
  place?: string;
  /** A line about it. Lines leave it out. */
  text?: ReactNode;
  /** What kind of event it is. Its color is the date tile's too, unless `color` says. */
  tag?: { label: string; color: EventColor; icon?: string };
  color?: EventColor;
  /** A page of its own, as a router path, which makes the title a link. */
  to?: string;
  /** Who has signed up, of how many it takes. */
  spots?: { taken: number; cap: number };
  /** A mark at a card's foot, or beside a row's tag, such as "Volunteers needed". */
  note?: { label: string; color: EventColor; icon?: string };
  /** Marks a line, such as the shift being signed up for. */
  selected?: boolean;
}

/** A soft fill and the text that reads on it. */
const softly = (color?: EventColor) =>
  color &&
  ({
    bgColor: color,
    backgroundColorShade: 'soft',
    textColor: color,
    colorShade: 'on-scheme',
  } as const);

/** An event's first day as a tile: the month, the day and its weekday. */
export function DateTile({
  date,
  end,
  color,
  isLarge,
}: {
  date: string;
  end?: string;
  color?: EventColor;
  isLarge?: boolean;
}) {
  const { locale } = useLocale();
  return (
    <time dateTime={date}>
      <Span
        className={`event-list-tile${isLarge ? ' is-large' : ''}`}
        aria-hidden="true"
        {...softly(color)}
      >
        <Span textSize="7" textWeight="semibold" textTransform="uppercase">
          {say(date, locale, { month: 'short' })}
        </Span>
        <Span textSize={isLarge ? '4' : '5'} textWeight="bold">
          {Number(date.slice(8))}
        </Span>
        <Span textSize="7">{say(date, locale, { weekday: 'short' })}</Span>
      </Span>
      <Span visibility="sr-only">{sayDays(date, end, locale)}</Span>
    </time>
  );
}
