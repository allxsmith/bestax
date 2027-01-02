import type { Board, Draft, Thing } from './board';
import { shelfFor } from './reading';
import { daysOn, weekdayOf } from './write';

/**
 * Reads a line such as "Varnish the oars 2 days Tobiah by Jun 2" into
 * something to do. What it understood can stand anywhere but at the start.
 */

/** The line in pieces, with the ones it understood marked. */
export interface Piece {
  text: string;
  isRead: boolean;
}

export interface Parsed {
  draft: Draft;
  pieces: Piece[];
  /** Whether the line says how long, who or when. */
  isDetailed: boolean;
}

/** The longest line it takes, and so the longest name. */
export const LONGEST = 90;

const MONTHS = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const WEEKDAYS = 'mon tue wed thu fri sat sun'.split(' ');

const two = (value: number) => String(value).padStart(2, '0');

/** A day as somebody types it, the next one of that name from today on. */
function readDay(text: string, today: string): string | null {
  const said = text.toLowerCase();
  if (said === 'today') return today;
  if (said === 'tomorrow') return daysOn(today, 1);
  const weekday = WEEKDAYS.indexOf(said.slice(0, 3));
  if (weekday >= 0 && /^[a-z]+$/.test(said))
    return daysOn(today, (weekday + 1 - weekdayOf(today) + 7) % 7);
  const named = /^([a-z]{3})[a-z]*\.? (\d{1,2})$/.exec(said);
  const slashed = /^(\d{1,2})\/(\d{1,2})$/.exec(said);
  const month = named
    ? MONTHS.indexOf(named[1]!) + 1
    : Number(slashed?.[1] ?? 0);
  const date = Number(named?.[2] ?? slashed?.[2] ?? 0);
  if (month < 1 || month > 12 || date < 1) return null;
  const thisYear = Number(today.slice(0, 4));
  // One that's just gone by is late, and one long gone is next year's.
  for (const year of [thisYear, thisYear + 1]) {
    const day = `${year}-${two(month)}-${two(date)}`;
    const isThere = date <= new Date(year, month, 0).getDate();
    if (isThere && daysOn(day, 180) >= today) return day;
  }
  return null;
}

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Words that say nothing about what a thing is like. */
const SMALL = new Set(
  'a an and at by for from in of on the to up with'.split(' ')
);
const wordsOf = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9’']+/)
    .filter(word => word.length > 1 && !SMALL.has(word));

/** What's already on the board that sounds like it, the closest first. */
export function soundsLike(board: Board, text: string, most = 3): Thing[] {
  const words = wordsOf(text);
  if (!words.length) return [];
  return board.things
    .map(thing => {
      const own = wordsOf(thing.title);
      return {
        thing,
        score: words.filter(word =>
          own.some(each => each.startsWith(word) || word.startsWith(each))
        ).length,
      };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, most)
    .map(({ thing }) => thing);
}

export function parse(board: Board, line: string): Parsed {
  const today = board.now.date;
  const found: { from: number; to: number }[] = [];
  const take = (pattern: RegExp, read: (text: string) => boolean) => {
    for (const match of line.matchAll(pattern)) {
      // Some of it has to be left to say what there is to do.
      if (match.index === 0 || !read(match[1]!)) continue;
      found.push({ from: match.index + 1, to: match.index + match[0].length });
      return;
    }
  };

  let days = 1;
  let who = board.you;
  let due: string | null = null;
  take(/\s(\d{1,2}) ?d(?:ays?)?(?=\s|$)/gi, text => {
    const said = Number(text);
    if (said < 1 || said > 20) return false;
    days = said;
    return true;
  });
  const names = board.people.map(({ name }) => name.split(' ')[0]!);
  take(
    new RegExp(`\\s(${names.map(escaped).join('|')})(?=\\s|$)`, 'gi'),
    text => {
      who =
        board.people.find(({ name }) =>
          name.toLowerCase().startsWith(`${text.toLowerCase()} `)
        )?.id ?? who;
      return true;
    }
  );
  take(
    /\sby (today|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day|mon|tue|wed|thu|fri|sat|sun|[a-z]+\.? \d{1,2}|\d{1,2}\/\d{1,2})(?=\s|$)/gi,
    text => {
      due = readDay(text, today);
      return due !== null;
    }
  );

  found.sort((a, b) => a.from - b.from);
  const pieces: Piece[] = [];
  let at = 0;
  for (const { from, to } of found) {
    if (from > at) pieces.push({ text: line.slice(at, from), isRead: false });
    pieces.push({ text: line.slice(from, to), isRead: true });
    at = to;
  }
  if (at < line.length) pieces.push({ text: line.slice(at), isRead: false });
  const title = pieces
    .filter(({ isRead }) => !isRead)
    .map(({ text }) => text.trim())
    .filter(Boolean)
    .join(' ');

  const alike = soundsLike(board, title, 1)[0];
  const own = board.things.find(thing => thing.who === who);
  return {
    draft: {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      days,
      who,
      area: (alike ?? own)?.area ?? board.areas[0]!.id,
      due,
      shelf: shelfFor(board, due)?.id ?? null,
    },
    pieces,
    isDetailed: found.length > 0,
  };
}
