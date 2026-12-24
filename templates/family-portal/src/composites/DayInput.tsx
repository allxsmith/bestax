// A day to pick, sent with its form as `2026-12-16`. `DateInput`'s own name
// would send the date the way the field writes it.
import { useState } from 'react';
import { DateInput, type DateInputProps } from '@allxsmith/bestax-bulma';

/** `2026-12-16` as that day's midnight here, which is what the picker reads. */
const toDate = (day: string) => new Date(`${day}T00:00:00`);

const toDay = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

export function DayInput({
  name,
  from,
  start,
  ...props
}: Pick<DateInputProps, 'label' | 'required' | 'color' | 'message'> & {
  name: string;
  /** The first day that can be picked. */
  from: string;
  /** The day it opens with. */
  start: string;
}) {
  const [day, setDay] = useState<Date | null>(() => toDate(start));
  return (
    <>
      <input type="hidden" name={name} value={day ? toDay(day) : ''} />
      {/* A card's body scrolls, which would cut the calendar off inside it. */}
      <DateInput
        {...props}
        value={day}
        onChange={setDay}
        min={toDate(from)}
        format="MM/DD/YYYY"
        locale="en-US"
        messageColor={props.color === 'danger' ? 'danger' : undefined}
        aria-invalid={props.color === 'danger' ? true : undefined}
        appendToBody
      />
    </>
  );
}
