// A day to pick. The form holds it as a `Date`, which is what the picker
// reads, and sends it as `2026-12-16`.
import { z } from 'zod';
import {
  FormDateInput,
  type FormDateInputProps,
} from '@allxsmith/bestax-forms';

/** `2026-12-16` as that day's midnight here, which is what the picker reads. */
export const toDate = (day: string) => new Date(`${day}T00:00:00`);

const toDay = (date: Date) =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** The day a field holds, as `2026-12-16`, or `missing` when it has none. */
export const dayPicked = (missing: string) =>
  z
    .date()
    .nullable()
    .transform((date, context) => {
      if (date) return toDay(date);
      context.addIssue({ code: 'custom', message: missing });
      return z.NEVER;
    });

export function DayInput({
  from,
  ...props
}: Pick<FormDateInputProps, 'name' | 'label' | 'required'> & {
  /** The first day that can be picked. */
  from: string;
}) {
  return (
    // A card's body scrolls, which would cut the calendar off inside it.
    <FormDateInput
      {...props}
      min={toDate(from)}
      format="MM/DD/YYYY"
      locale="en-US"
      appendToBody
    />
  );
}
