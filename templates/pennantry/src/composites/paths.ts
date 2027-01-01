import { weekToAddress } from '../data/season';

/** A campaign's page, on the whole season or on one week. */
export const campaignPath = (id: string, week?: number) =>
  `/campaigns/${id}${week === undefined ? '' : `?week=${weekToAddress(week)}`}`;
