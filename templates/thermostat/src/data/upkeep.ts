/** When the filter and the heat pump are next due. */
import { addDays, daysBetween } from '../stat/time';
import type { Settings } from './settings';

export const filterDue = ({ filterChanged, filterEvery }: Settings) =>
  addDays(filterChanged, filterEvery);

export const filterLeft = (settings: Settings, now: Date) =>
  daysBetween(now, filterDue(settings));

/** A heat pump is looked over once a year. */
export const serviceDue = ({ serviced }: Settings) =>
  new Date(serviced.getFullYear() + 1, serviced.getMonth(), serviced.getDate());
