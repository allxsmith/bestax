import { useRef, useState } from 'react';
import { Block, DateInput, StatusRegion } from '@allxsmith/bestax-bulma';
import type { FormProblem } from '../blocks/inquiry-form';

/** The `format` that shows a day as `MM/DD/YYYY`, in `en-US`. */
const FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/** A day as `YYYY-MM-DD`, on the visitor's own calendar, or empty for none. */
const isoOf = (day: Date | null) =>
  day
    ? [
        String(day.getFullYear()).padStart(4, '0'),
        String(day.getMonth() + 1).padStart(2, '0'),
        String(day.getDate()).padStart(2, '0'),
      ].join('-')
    : '';

/** The day so many days from today, as `YYYY-MM-DD`. */
export function dayFromNow(days: number) {
  const now = new Date();
  return isoOf(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  );
}

/**
 * A day from what's typed, `01/30/2027` or `01302027`, or from the
 * `2027-01-30` a form keeps. Null when it's none of them, or no such day.
 */
function parseDay(text: string): Date | null {
  const typed = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$|^(\d{2})(\d{2})(\d{4})$/.exec(
    text.trim()
  );
  const kept = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  const parts = typed
    ? [typed[3] ?? typed[6], typed[1] ?? typed[4], typed[2] ?? typed[5]]
    : kept?.slice(1);
  if (!parts) return null;
  const [year, month, date] = parts.map(Number);
  // Set apart, since new Date() reads the years 0 to 99 as 1900 to 1999, and
  // a phone's own field passes through them as a year is typed.
  const day = new Date(2000, 0, 1);
  day.setFullYear(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
}

/** What's wrong with a day that has to be today or later, if anything. */
export function dayProblem(value: string) {
  if (!value) return 'Enter a date, such as 01/30/2027';
  if (value < dayFromNow(0)) return 'Pick today or a later day';
  return undefined;
}

/** What the field says aloud, with a new `id` each time. */
interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

interface DayFieldProps {
  id: string;
  label: string;
  /** The icon before the day. The calendar's is on its button. */
  icon: string;
  /** The day as `YYYY-MM-DD`, or empty. */
  value: string;
  onChange: (value: string) => void;
  /** What the form found wrong when it was last sent, this field or others. */
  problems: FormProblem[];
}

/**
 * A day from today on, typed or picked from the calendar. A day before today
 * is off in the calendar. Typed, it's kept and named, so the form that holds
 * the field checks it with `dayProblem` before it sends.
 */
export function DayField({
  id,
  label,
  icon,
  value,
  onChange,
  problems,
}: DayFieldProps) {
  const isWrong = problems.some(({ field }) => field === id);
  const [typing, setTyping] = useState(false);
  // Whether something was typed as focus last left the field, so a day that
  // isn't one is named without waiting for the form.
  const [typed, setTyped] = useState(false);
  // Read from the day as it is now, so a new one clears the last one's.
  const problem = isWrong || typed ? dayProblem(value) : undefined;
  // Why a day was refused, said as the field is left, since the focus has gone
  // by then. Each new list of problems takes the focus and gives the reason
  // itself, so it clears this.
  const [said, setSaid] = useState<Said[]>([]);
  const linesRef = useRef(0);
  const [heard, setHeard] = useState(problems);
  if (problems !== heard) {
    setHeard(problems);
    setSaid([]);
  }
  // The field itself doesn't read its text when focus goes to the calendar's
  // button, so it's read here.
  const read = (text: string) => {
    const day = isoOf(parseDay(text));
    if (day !== value) onChange(day);
    setTyped(text.trim() !== '');
    const why = text.trim() ? dayProblem(day) : undefined;
    setSaid(why ? [{ id: String(++linesRef.current), text: why }] : []);
  };
  return (
    // An Intl format makes the field plain text, read whole as it's left. The
    // earliest day lifts while someone types, since the field would put the
    // last day back without a word. A phone's own date field keeps it.
    <Block
      mb="0"
      // The text alone, since the field's own `onBlur` waits until its
      // calendar is left as well.
      onFocus={({ target }) => {
        if (target instanceof HTMLInputElement)
          setTyping(target.type !== 'date');
      }}
      onBlur={({ target }) => {
        if (!(target instanceof HTMLInputElement)) return;
        setTyping(false);
        read(target.value);
      }}
    >
      <DateInput
        id={id}
        label={label}
        format={FORMAT}
        locale="en-US"
        parse={parseDay}
        placeholder="MM/DD/YYYY"
        iconLeftName={icon}
        triggerIconName="calendar-day"
        openOnFocus={false}
        min={typing ? undefined : (parseDay(dayFromNow(0)) ?? undefined)}
        value={parseDay(value)}
        onChange={day => {
          setSaid([]);
          onChange(isoOf(day));
        }}
        // Always a line here: one that came as the field is left would move the
        // form's button out from under the click that left it.
        message={problem ?? 'Today or later.'}
        messageColor={problem ? 'danger' : undefined}
        color={problem ? 'danger' : undefined}
        aria-invalid={problem ? true : undefined}
      />
      <StatusRegion items={said} describe={sayText} />
    </Block>
  );
}
