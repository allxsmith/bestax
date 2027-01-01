import type { Reason } from '../data/day.ts';
import type { Period } from '../data/history.ts';

/** The Stops page, open on the rows a chart counts. */
export const mayMissBy = (closes: string) =>
  `/stops?status=may-miss&by=${encodeURIComponent(closes)}`;

export const failedFor = (reason: Reason, period: Period) =>
  `/stops?when=${period}&reason=${encodeURIComponent(reason)}`;
