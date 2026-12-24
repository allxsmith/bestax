// Days as a form takes them: typed as MM/DD/YYYY, kept as YYYY-MM-DD.

/** A picked day as YYYY-MM-DD, on the visitor's own calendar. */
export const isoDay = (date: Date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');

/** A YYYY-MM-DD day as a date on the visitor's own calendar. */
export const localDay = (iso: string) => {
  const [year, month, date] = iso.split('-').map(Number);
  return new Date(year, month - 1, date);
};

/** The `format` that shows a day as MM/DD/YYYY. */
export const DAY_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
  year: 'numeric',
};

/**
 * A day from what's typed, `01/15/2027` or `01152027`, or from a phone's own
 * field, `2027-01-15`. Null when it's none of them, or no such day.
 */
export const parseDay = (typed: string) => {
  // The year goes last, so one check covers both orders.
  const words = typed.trim().replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$2/$3/$1');
  const parts = /^(?=\d{8}$|\d+\/\d+\/)(\d{1,2})\/?(\d{1,2})\/?(\d{4})$/.exec(
    words
  );
  if (!parts) return null;
  const [month, date, year] = parts.slice(1).map(Number);
  const day = new Date(year, month - 1, date);
  return day.getMonth() === month - 1 && day.getDate() === date ? day : null;
};

/** A YYYY-MM-DD day in full: "Friday, December 18". */
export const fullDay = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

/** `text` with each time kept on one line with its AM or PM. */
export const oneLine = (text: string) =>
  text.replace(/ (?=[AP]M\b)/g, '\u00a0');
