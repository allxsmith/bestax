/** Reads the whole tracker. */
import type { Fix, History, Promises, TeamHours, Tracker } from './tracker';

export interface Read {
  teams: TeamHours[];
  fixes: Fix[];
  promises: Promises;
  usualPromises: Promises;
  history: History;
}

export const readAll = async (tracker: Tracker): Promise<Read> => {
  const [teams, fixes, promises, usualPromises, history] = await Promise.all([
    tracker.teams(),
    tracker.findings(),
    tracker.promises(),
    tracker.usualPromises(),
    tracker.history(),
  ]);
  return { teams, fixes, promises, usualPromises, history };
};
