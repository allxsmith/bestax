// Days as the bank's pages write them. The ones a form takes are the
// card-dialogs block's.
export {
  DAY_FORMAT,
  isoDay,
  localDay,
  parseDay,
} from '../blocks/card-dialogs/days';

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
