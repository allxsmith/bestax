// The form that sets when you're away: one field for when it starts and ends,
// typed or picked, and what's wrong with it said under it.
import { useEffect, useRef, useState } from 'react';
import type { FocusEvent, FormEvent } from 'react';
import {
  Button,
  Buttons,
  DateTimeRangeInput,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { mailApi } from '../api';
import type { TimeAway } from '../away';
import { TODAY } from '../data/seed';
import { addMinutes, dayInFull, momentInFull, time } from '../dates';
import { useApp } from './useApp';
import { useAway } from './useAway';

const FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
};

/**
 * Six months on. The calendar marks the visitor's own today, which is long
 * after the demo's, so stopping it here keeps that day out of it, until a
 * picker can be told which day it is (allxsmith/bestax#3295). The mark on the
 * demo's day is in index.css.
 */
const LAST = addMinutes(`${TODAY}T23:59`, 184 * 24 * 60);

type Range = [Date | null, Date | null];

// The picker holds a date in the browser's own time zone, and a moment here is
// only what a clock on the wall says, so it goes over as the same clock time.
const toPicker = (at: string) => new Date(`${at}:00`);
const two = (n: number) => String(n).padStart(2, '0');
const fromPicker = (date: Date | null) =>
  date &&
  `${String(date.getFullYear()).padStart(4, '0')}-${two(date.getMonth() + 1)}-${two(date.getDate())}T${two(date.getHours())}:${two(date.getMinutes())}`;

/**
 * What's typed, as 3/17/2026, 9:00 AM, or 9 am, or 21:00. Null if it's none.
 * In spring the visitor's clocks can skip an hour, and a time in it, which the
 * picker can't hold, comes back as `isSkipped`.
 */
function readTyped(typed: string): { date: Date; isSkipped: boolean } | null {
  const parts =
    /^(\d{1,2})\/(\d{1,2})\/(\d{4}),?\s+(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i.exec(
      typed.trim()
    );
  if (!parts) return null;
  const [month, day, year, hour, minute] = parts
    .slice(1, 6)
    .map(part => Number(part ?? 0));
  const half = parts[6]?.toLowerCase();
  // With no AM or PM, only an hour past noon can't be taken for the other half.
  if (half ? hour < 1 || hour > 12 : hour < 13 || hour > 23 || !parts[5])
    return null;
  if (minute > 59) return null;
  const at = half ? (hour % 12) + (half === 'pm' ? 12 : 0) : hour;
  const date = new Date(year, month - 1, day, at, minute);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return {
    date,
    isSkipped: date.getHours() !== at || date.getMinutes() !== minute,
  };
}

function parse(typed: string) {
  const read = readTyped(typed);
  return read && !read.isSkipped ? read.date : null;
}

/**
 * The next quarter of an hour, or now itself late in the day: the demo's clock
 * stops before midnight, so a start past it would never come.
 */
function nextQuarter(now: string) {
  const next = addMinutes(now, 15 - (Number(now.slice(-2)) % 15));
  return next.startsWith(TODAY) ? next : now;
}

interface Wrong {
  end: number;
  words: string;
  /** For words with the time in them, so they aren't said again as it goes on. */
  id?: string;
}

/** What's wrong with a time away, and which end of it. */
function wrongWith(
  [from, to]: [string | null, string | null],
  now: string,
  since: string,
  before?: string
): Wrong | undefined {
  if (!from && !to)
    return { end: 0, words: 'Say when it starts and when it ends.' };
  if (!from) return { end: 0, words: 'Say when it starts.' };
  if (!to) return { end: 1, words: 'Say when it ends.' };
  // "Now" goes on being fine while the form is open, and so does the start of
  // one that's already on.
  if (from < since && from !== before)
    return {
      end: 0,
      id: 'start-passed',
      words: `That start has passed. It’s ${time(now)} now.`,
    };
  if (to <= from) return { end: 1, words: 'It has to end after it starts.' };
  if (to <= now)
    return {
      end: 1,
      id: 'end-passed',
      words: `That end has passed. It’s ${time(now)} now.`,
    };
  if (to > LAST) return { end: 1, words: 'It has to end within six months.' };
  return undefined;
}

const sayText = ({ text }: { text: string }) => text;

export function AwayForm({
  time: was,
  onDone,
}: {
  /** The one being changed, or none to set the first. */
  time?: TimeAway;
  onDone: () => void;
}) {
  const { now } = useAway();
  const { send } = useApp();
  // What it opened with. The time away may end meanwhile, and what's being
  // typed stays.
  const [before] = useState(was?.from);
  const [since, setSince] = useState(now);
  // Resetting the demo's mail takes its clock back.
  if (now < since) setSince(now);
  const [range, setRange] = useState<Range>(() => [
    toPicker(was?.from ?? nextQuarter(now)),
    // Tomorrow morning.
    toPicker(was?.to ?? addMinutes(`${TODAY}T09:00`, 24 * 60)),
  ]);
  /** What was typed at each end that can't be read. */
  const [unread, setUnread] = useState<(string | undefined)[]>([]);
  const [isChecked, setChecked] = useState(false);
  const fieldRef = useRef<HTMLDivElement>(null);
  /** Whether each end was typed in since it was last left. */
  const typedRef = useRef([false, false]);
  const inputs = () => [...(fieldRef.current?.querySelectorAll('input') ?? [])];
  useEffect(() => fieldRef.current?.querySelector('input')?.focus(), []);

  const check = (
    dates: Range,
    typed: (string | undefined)[]
  ): Wrong | undefined => {
    const end = typed.findIndex(Boolean);
    if (end >= 0) {
      const text = typed[end]!;
      const shown = text.length > 24 ? `${text.slice(0, 23)}…` : text;
      return {
        end,
        words: readTyped(text)
          ? `“${shown}” is skipped where you are. The clocks go forward then.`
          : `“${shown}” isn’t a date and time, like 03/17/2026, 9:00 AM.`,
      };
    }
    const [from, to] = dates.map(fromPicker);
    return wrongWith([from, to], now, since, before);
  };
  const wrong = check(range, unread);
  const problem = isChecked || unread.some(Boolean) ? wrong?.words : undefined;

  // The picker puts back what it had when it can't take what's typed. An end
  // before its start, or nothing at all, stays here, with what's wrong under it.
  // Only text that isn't a date goes, quoted in the line that refuses it, and
  // leaving what was put back doesn't settle that.
  const read = ({ target, relatedTarget }: FocusEvent<HTMLElement>) => {
    const end = inputs().indexOf(target as HTMLInputElement);
    if (end >= 0 && typedRef.current[end]) {
      typedRef.current[end] = false;
      const typed = (target as HTMLInputElement).value.trim();
      const date = parse(typed);
      setUnread(last => {
        const next = [last[0], last[1]];
        next[end] = typed && !date ? typed : undefined;
        return next;
      });
      if ((date || !typed) && fromPicker(date) !== fromPicker(range[end]))
        setRange(([from, to]) => (end ? [from, date] : [date, to]));
    }
    // Between its two ends there's more to come.
    if (!fieldRef.current?.contains(relatedTarget as Node | null))
      setChecked(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const [from, to] = range.map(fromPicker);
    if (wrong || !from || !to) {
      setChecked(true);
      return inputs()[wrong?.end ?? 0]?.focus();
    }
    const isSaved = await send(
      () => mailApi.away({ from, to }),
      `Your time away is set. You’re back ${momentInFull(to)}`
    );
    if (isSaved) onDone();
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label="Your time away"
      className="away-form"
    >
      <div
        ref={fieldRef}
        onBlur={read}
        onInput={({ target }) => {
          const end = inputs().indexOf(target as HTMLInputElement);
          if (end >= 0) typedRef.current[end] = true;
        }}
      >
        <DateTimeRangeInput
          label="Away from and until"
          labels={{ rangeStart: 'Away from', rangeEnd: 'Away until' }}
          value={range}
          onChange={([from, to]) => {
            // It clears an end that a new start passes. This keeps it.
            const next: Range = [from ?? range[0], to ?? range[1]];
            setRange(next);
            setUnread(last =>
              last.map((t, i) => (next[i] === range[i] ? t : undefined))
            );
            setChecked(false);
          }}
          min={toPicker(since)}
          max={toPicker(LAST)}
          format={FORMAT}
          parse={parse}
          locale="en-US"
          hourFormat="12"
          openOnFocus={false}
          mobileNative={false}
          iconLeftName=""
          triggerIconName="calendar-day"
          message={problem ?? `Today is ${dayInFull(now)}.`}
          messageColor={problem ? 'danger' : undefined}
        />
      </div>
      <StatusRegion
        items={problem ? [{ id: wrong?.id ?? problem, text: problem }] : []}
        describe={sayText}
      />
      <Buttons mt="3" mb="0">
        <Button type="submit" color="primary">
          Save
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </Buttons>
    </form>
  );
}
