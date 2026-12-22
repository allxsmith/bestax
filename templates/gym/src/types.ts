/** The kinds of class, by the key the timetable's address uses. */
export type TypeKey =
  'strength' | 'conditioning' | 'cycle' | 'boxing' | 'yoga' | 'run';

/** The Bulma colors that have a soft shade, a class type's and a tag's. */
export type ColorName =
  'primary' | 'link' | 'info' | 'success' | 'warning' | 'danger';

/** An hour of the day on the open gym floor, and how full it is out of 100. */
export interface BusyHour {
  hour: string;
  full: number;
}
