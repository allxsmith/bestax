import { Box, Span } from '@allxsmith/bestax-bulma';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** A day written `2026-12-17`, in words: its weekday, month and day. */
export function dayParts(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  // Noon, so no time zone's offset moves it to the day before or after.
  const weekday = DAYS[new Date(year, month - 1, day, 12).getDay()];
  return { year, day, weekday, month: MONTHS[month - 1] };
}

/** "Thursday, December 17". */
export function longDay(date: string) {
  const { weekday, month, day } = dayParts(date);
  return `${weekday}, ${month} ${day}`;
}

/** "7:00 PM", from `19:00`. */
export function clock(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  const twelve = hour % 12 || 12;
  return `${twelve}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}

/**
 * A meeting's date as a small calendar leaf: the month on primary over the
 * day and the weekday. It's a picture of the date beside the date in words,
 * so a screen reader skips it.
 */
export function DateTile({ date }: { date: string }) {
  const { month, day, weekday } = dayParts(date);
  return (
    <Box
      p="0"
      mb="0"
      overflow="hidden"
      textAlign="centered"
      flexShrink="0"
      aria-hidden
    >
      <Span
        display="block"
        bgColor="primary"
        textColor="white"
        textSize="7"
        textWeight="semibold"
        textTransform="uppercase"
        px="4"
      >
        {month.slice(0, 3)}
      </Span>
      <Span display="block" textSize="4" textWeight="bold" px="4">
        {day}
      </Span>
      <Span display="block" textSize="7" textColor="grey" pb="1">
        {weekday.slice(0, 3)}
      </Span>
    </Box>
  );
}
