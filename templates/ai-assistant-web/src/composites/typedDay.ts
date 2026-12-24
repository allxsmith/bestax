import { useRef, useState, type FocusEvent } from 'react';

/** The `format` that shows a day as 12/05/2026, in plain text that's read whole. */
export const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/** The same with a time, as 12/05/2026, 5:00 PM. */
export const MOMENT_FORMAT: Intl.DateTimeFormatOptions = {
  ...DAY_FORMAT,
  hour: 'numeric',
  minute: '2-digit',
};

/**
 * A day from what's typed: 12/05/2026, 12052026 or 2026-12-05. Null when it's
 * none of them, or no such day.
 */
export function parseDay(typed: string): Date | null {
  // The year goes last, so one check covers both orders.
  const text = typed.trim().replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$2/$3/$1');
  const parts = /^(?=\d{8}$|\d+\/\d+\/)(\d{1,2})\/?(\d{1,2})\/?(\d{4})$/.exec(
    text
  );
  if (!parts) return null;
  const [month, date, year] = parts.slice(1).map(Number);
  const day = new Date(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
}

/** A day and a time from what's typed: 12/05/2026, 5:00 PM, or 17:00. */
export function parseMoment(typed: string): Date | null {
  const parts = /^(\S+?),?\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i.exec(
    typed.trim()
  );
  const day = parts && parseDay(parts[1]);
  if (!day) return null;
  const [hour, minute] = [Number(parts[2]), Number(parts[3] ?? 0)];
  const half = parts[4]?.toLowerCase();
  // An hour alone could be either half of the day.
  if (!half && !parts[3]) return null;
  if (minute > 59 || (half ? hour < 1 || hour > 12 : hour > 23)) return null;
  day.setHours(
    half ? (hour % 12) + (half === 'pm' ? 12 : 0) : hour,
    minute,
    0,
    0
  );
  return day;
}

/** What a `StatusRegion` says of a refused date. */
export const sayWhy = ({ why }: { why: string }) => why;

/**
 * Why a date field didn't take what was typed. The field puts back what it
 * had as it's left, so the line under it gives the reason. `read` is the
 * field's own `parse`, and `held` the date it holds, or a range's two. `limit`
 * says what's wrong with a date it can read, where `end` is 1 for a range's
 * last date.
 * Pass `onBlur` to the field, or for a range to an element around it: a
 * range's own `onBlur` waits until both its inputs are left, and the first has
 * put its date back by then. Give `said` and `sayWhy` to a `StatusRegion`
 * beside it, since the focus is elsewhere by the time the reason shows. The
 * reason goes once another date is held, and `settle` takes it away where the
 * same one may be chosen again.
 */
export function useRefused(
  read: (typed: string) => Date | null,
  held: (Date | null)[],
  limit?: (date: Date, end: number) => string | undefined
) {
  // Which of the field's inputs it was: a range has two, the start first.
  const countRef = useRef(0);
  const [refused, setRefused] = useState<{
    id: string;
    end: number;
    why: string;
    held?: number;
  }>();
  if (refused && refused.held !== held[refused.end]?.getTime())
    setRefused(undefined);
  return {
    refused,
    said: refused ? [refused] : [],
    settle: () => setRefused(undefined),
    onBlur: ({ target, currentTarget }: FocusEvent<HTMLElement>) => {
      // The calendar and its button are inside the field too.
      if (!(target instanceof HTMLInputElement)) return;
      const end =
        currentTarget instanceof HTMLInputElement ||
        target === currentTarget.querySelector('input')
          ? 0
          : 1;
      const typed = target.value.trim();
      const date = read(typed);
      const why = !typed
        ? undefined
        : date
          ? limit?.(date, end)
          : `“${typed}” isn't a date`;
      if (why) {
        const id = String(++countRef.current);
        return setRefused({ id, end, why, held: held[end]?.getTime() });
      }
      // Leaving a range's other end doesn't settle this one.
      setRefused(last => (last?.end === end ? undefined : last));
    },
  };
}
