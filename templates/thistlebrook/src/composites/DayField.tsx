// A day, typed as MM/DD/YYYY or picked from the calendar.
import { useRef, useState } from 'react';
import { Block, DateInput, StatusRegion } from '@allxsmith/bestax-bulma';
import { DAY_FORMAT, isoDay, localDay, parseDay } from '../data/days';

interface Said {
  id: string;
  text: string;
}
const sayText = ({ text }: Said) => text;

export function DayField({
  id,
  label,
  value,
  min,
  max,
  hint = 'As MM/DD/YYYY',
  problem,
  onChange,
  onRefused,
}: {
  id: string;
  label: string;
  /** YYYY-MM-DD, or empty before a day is picked. */
  value: string;
  min: string;
  max: string;
  hint?: string;
  /** What's wrong with it once the form has checked, such as no day at all. */
  problem?: string;
  onChange: (day: string) => void;
  /**
   * Told why a typed day was refused, and `undefined` once the field has one
   * it takes. The field puts back the day it had, so the form stops on this.
   */
  onRefused: (why: string | undefined) => void;
}) {
  const [why, setWhy] = useState<string>();
  const [said, setSaid] = useState<Said[]>([]);
  const wrong = why ?? problem;
  const linesRef = useRef(0);
  const settle = (next?: string) => {
    setWhy(next);
    onRefused(next);
    setSaid(next ? [{ id: String(++linesRef.current), text: next }] : []);
  };
  const read = (text: string) => {
    const typed = text.trim();
    // The field puts back its day when it's left empty, but a form that sends
    // money must not go ahead on a day somebody took out.
    if (!typed && value) onChange('');
    const day = parseDay(typed);
    const iso = day && isoDay(day);
    settle(
      typed && !iso
        ? `“${typed}” isn't a date`
        : iso && iso < min
          ? `${typed} is too early`
          : iso && iso > max
            ? `${typed} is too late`
            : undefined
    );
  };
  return (
    <Block
      mb="3"
      onBlur={({ target }) => {
        if (target instanceof HTMLInputElement) read(target.value);
      }}
    >
      <DateInput
        id={id}
        label={label}
        format={DAY_FORMAT}
        locale="en-US"
        parse={parseDay}
        iconLeftName=""
        triggerIconName="calendar-day"
        openOnFocus={false}
        mobileNative={false}
        min={localDay(min)}
        max={localDay(max)}
        value={value ? localDay(value) : null}
        onChange={day => {
          onChange(day ? isoDay(day) : '');
          settle();
        }}
        message={wrong ?? hint}
        messageColor={wrong ? 'danger' : undefined}
        aria-invalid={wrong ? true : undefined}
      />
      <StatusRegion items={said} describe={sayText} />
    </Block>
  );
}
