import type { Ahead, Period } from '../data/history.ts';

/** The Visits page, open on the no-shows a chart's bar counts. */
export const noShowsOf = (ahead: Ahead, period: Period) =>
  `/visits?when=${period}&ahead=${encodeURIComponent(ahead)}`;

export const pageOf = (clinician: { id: string }) =>
  `/clinicians/${clinician.id}`;
