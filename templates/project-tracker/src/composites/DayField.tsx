import type { ComponentProps } from 'react';
import { DateInput } from '@allxsmith/bestax-bulma';

/** Shows a day as 06/12/2027, in plain text that's read whole. */
const FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/**
 * The day that was typed: 06/12/2027, 06122027, or the 2027-06-12 of a
 * phone's own field. Null when it's no such day.
 */
function dayOf(typed: string) {
  const text = typed.trim().replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$2/$3/$1');
  const [, month, date, year] = (
    /^(\d\d?)\/(\d\d?)\/(\d{4})$/.exec(text) ??
    /^(\d\d)(\d\d)(\d{4})$/.exec(text) ??
    []
  ).map(Number);
  if (!month || !date || !year) return null;
  const day = new Date(year, month - 1, date);
  // A year under 100 would be read as one of the 1900s.
  return day.getFullYear() === year &&
    day.getMonth() === month - 1 &&
    day.getDate() === date
    ? day
    : null;
}

/**
 * A date field that doesn't swallow what was typed. Left with a day it can't
 * take, a `DateInput` goes back to the one it had without a word, so `onLeave`
 * hears whether the text it was left with is a day, or nothing at all. A day
 * picked from the calendar is one too.
 */
export function DayField({
  onLeave,
  onChange,
  ...props
}: ComponentProps<typeof DateInput> & {
  onLeave: (isRead: boolean) => void;
}) {
  return (
    <div
      onBlur={({ target }) => {
        // The calendar and its button are in here too.
        if (target instanceof HTMLInputElement)
          onLeave(!target.value.trim() || dayOf(target.value) !== null);
      }}
    >
      <DateInput
        appendToBody
        format={FORMAT}
        locale="en-US"
        parse={dayOf}
        placeholder="MM/DD/YYYY"
        openOnFocus={false}
        {...props}
        onChange={day => {
          onChange?.(day);
          onLeave(true);
        }}
      />
    </div>
  );
}
