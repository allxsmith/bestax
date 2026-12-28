// The school days a child is away, sent with the form as one `days` for each.
// It starts empty: a day already picked would go to the office with the rest.
import { useState } from 'react';
import { MultiDateInput } from '@allxsmith/bestax-bulma';
import { LAST_DAY, TODAY } from '../data/seed';
import { noSchool } from '../dates';

/** `2026-12-16` as that day's midnight here, which is what the picker reads. */
const toDate = (day: string) => new Date(`${day}T00:00:00`);

const toDay = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

export function DaysInput({ wrong }: { wrong?: string }) {
  const [days, setDays] = useState<Date[]>([]);
  return (
    // A card's body scrolls, which would cut the calendar off inside it.
    <MultiDateInput
      label="Days"
      name="days"
      placeholder="Pick each day"
      value={days}
      onChange={setDays}
      min={toDate(TODAY)}
      max={toDate(LAST_DAY)}
      shouldDisableDate={date => noSchool(toDay(date))}
      format={{ month: 'short', day: 'numeric' }}
      locale="en-US"
      required
      color={wrong ? 'danger' : undefined}
      messageColor={wrong ? 'danger' : undefined}
      aria-invalid={wrong ? true : undefined}
      message={
        <>
          {wrong && `${wrong} `}
          {/* The field shows only as many as fit. */}
          {days.length > 3 && `${days.length} days picked. `}
          Weekends and days off can’t be picked. If you’ve already reported a
          day, this report replaces it.
        </>
      }
      appendToBody
    />
  );
}
