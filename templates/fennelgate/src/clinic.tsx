import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';
import { AS_BOOKED, SUGGESTED, type Day, type Later } from './data/day.ts';
import { list, time } from './data/format.ts';

interface Clinic {
  /** The day every page draws from: as booked, or with people asked to come later. */
  day: Day;
  /** Who the clinic could ask to come later, whether it has or not. */
  later: Later | null;
  isMoved: boolean;
  moveArrival: () => void;
  undoMove: () => void;
}

const ClinicContext = createContext<Clinic | null>(null);

/** `16:00, 16:20 and 16:40`: the visits, by when they're booked. */
export const bookedTimes = ({ before }: Later) =>
  list(before.map(visit => time(visit.booked)));

/** What a screen reader hears once their arrival has moved, or moved back. */
const outcome = (later: Later, isMoved: boolean) =>
  isMoved
    ? `${later.clinician.short}’s ${bookedTimes(later)} visits are asked to come ${later.minutes} minutes later. They should wait ${later.waitAfter} minutes on average, not ${later.waitBefore}.`
    : `${later.clinician.short}’s ${bookedTimes(later)} visits come when they were booked to again. They should wait ${later.waitBefore} minutes on average.`;

interface Said {
  id: string;
  text: string;
}
const textOf = (said: Said) => said.text;

/**
 * Holds the one thing a visitor changes, whether people are asked to come
 * later, above the router's pages, so every page agrees. Both days are run
 * from the same bookings, so undoing goes back to the very day there was
 * before.
 */
export function ClinicProvider({ children }: { children: ReactNode }) {
  const [isMoved, setIsMoved] = useState(false);
  const [said, setSaid] = useState<Said[]>([]);
  const clinic = useMemo((): Clinic => {
    const turn = (next: boolean) => {
      if (!SUGGESTED) return;
      setIsMoved(next);
      const text = outcome(SUGGESTED, next);
      setSaid(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
    };
    return {
      day: isMoved && SUGGESTED ? SUGGESTED.day : AS_BOOKED,
      later: SUGGESTED,
      isMoved,
      moveArrival: () => turn(true),
      undoMove: () => turn(false),
    };
  }, [isMoved]);
  return (
    <ClinicContext value={clinic}>
      {children}
      <StatusRegion items={said} describe={textOf} />
    </ClinicContext>
  );
}

export function useClinic() {
  const clinic = useContext(ClinicContext);
  if (!clinic) throw new Error('useClinic needs a ClinicProvider above it');
  return clinic;
}
