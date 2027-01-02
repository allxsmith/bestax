/** The plan every page reads, and the ways to change it. */
import { createContext, useContext } from 'react';
import type { Severity, TeamId } from '../blocks/skelderby-world';
import type { Desk, Hours, Job, Loan } from '../data/plan';
import type { Fix, History, Promises } from '../data/tracker';
import type { Said } from './hooks';

export interface DeskValue {
  /** What the plan is worked out from: the teams, their fixes to do, the promises. */
  desk: Desk;
  /** Every fix, done ones too. */
  fixes: Fix[];
  history: History;
  /** The days each severity has before anyone changes them. */
  usualPromises: Promises;
  hours: Hours;
  usual: Hours;
  jobs: Job[];
  /** The plan at the usual hours. */
  before: Job[];
  /** Whether any team's hours differ from its usual ones. */
  isMoved: boolean;
  setHours: (team: TeamId, hours: number) => void;
  lendHours: (loan: Loan) => void;
  putHoursBack: () => void;
  setPromise: (severity: Severity, days: number) => void;
  putPromisesBack: () => void;
  markDone: (fix: Fix, isDone: boolean) => void;
  /** The last change, for a screen reader to hear. */
  said: Said[];
  /** What didn't save, if something didn't. */
  problem: string | null;
}

export const DeskContext = createContext<DeskValue | null>(null);

export function useDesk() {
  const desk = useContext(DeskContext);
  if (!desk) throw new Error('useDesk needs a DeskProvider around it');
  return desk;
}
