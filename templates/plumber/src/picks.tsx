import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { billFor, FIRST_PICK } from './prices.ts';

/** What's been typed into the booking so far. */
export interface Draft {
  slotId: string;
  name: string;
  phone: string;
  address: string;
  town: string;
  note: string;
}

const PicksContext = createContext<{
  picks: string[];
  setPicks: (ids: string[]) => void;
  draft: Draft | null;
  keepDraft: (draft: Draft | null) => void;
} | null>(null);

/** Keeps what's wrong, and a booking half filled in, from page to page. */
export function PicksProvider({ children }: { children: ReactNode }) {
  const [picks, setPicks] = useState(FIRST_PICK);
  const [draft, keepDraft] = useState<Draft | null>(null);
  const value = useMemo(
    () => ({ picks, setPicks, draft, keepDraft }),
    [picks, draft]
  );
  return <PicksContext value={value}>{children}</PicksContext>;
}

/** The jobs picked, and what they come to. */
export function usePicks() {
  const held = useContext(PicksContext);
  if (!held) throw new Error('usePicks needs a PicksProvider around it');
  return { ...held, bill: billFor(held.picks) };
}
