import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { StatusRegion } from '@allxsmith/bestax-bulma';
import { AS_PLANNED, SUGGESTED, type Day, type Move } from './data/day.ts';
import { count, time } from './data/format.ts';

interface Board {
  /** The day every page draws from: as planned, or as the move leaves it. */
  day: Day;
  /** The move the board suggests, made or not. */
  move: Move | null;
  isMoved: boolean;
  makeMove: () => void;
  undoMove: () => void;
}

const BoardContext = createContext<Board | null>(null);

const stopNumbers = (move: Move) =>
  move.given.map(stop => stop.no).join(' and ');

const finishes = (round: { van: { id: string }; finish: number }) =>
  `${round.van.id} makes its last stop at ${time(round.finish)}`;

/** What a screen reader hears once stops have moved, or gone back. */
const outcome = (move: Move, isMoved: boolean) =>
  isMoved
    ? `Moved stops ${stopNumbers(move)} from ${move.giver.van.id} to ${move.taker.van.id}. ${finishes(move.giverAfter)}. ${count(move.day.mayMiss, 'stop')} may still miss the promised hour.`
    : `Stops ${stopNumbers(move)} are back with ${move.giver.van.id}. ${finishes(move.giver)}. ${count(AS_PLANNED.mayMiss, 'stop')} may miss the promised hour.`;

interface Said {
  id: string;
  text: string;
}
const textOf = (said: Said) => said.text;

/**
 * Holds the one thing a visitor changes, whether the stops are moved, above
 * the router's pages, so every page agrees. Both days are worked out from the
 * same stops, so undoing goes back to the very day there was before.
 */
export function BoardProvider({ children }: { children: ReactNode }) {
  const [isMoved, setIsMoved] = useState(false);
  const [said, setSaid] = useState<Said[]>([]);
  const board = useMemo((): Board => {
    const turn = (next: boolean) => {
      if (!SUGGESTED) return;
      setIsMoved(next);
      const text = outcome(SUGGESTED, next);
      setSaid(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
    };
    return {
      day: isMoved && SUGGESTED ? SUGGESTED.day : AS_PLANNED,
      move: SUGGESTED,
      isMoved,
      makeMove: () => turn(true),
      undoMove: () => turn(false),
    };
  }, [isMoved]);
  return (
    <BoardContext value={board}>
      {children}
      <StatusRegion items={said} describe={textOf} />
    </BoardContext>
  );
}

export function useBoard() {
  const board = useContext(BoardContext);
  if (!board) throw new Error('useBoard needs a BoardProvider above it');
  return board;
}
