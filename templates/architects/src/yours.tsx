import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { FIRST_SIZE, type Size } from './costs.ts';
import { inquiries } from './inquiries/index.ts';
import type { Inquiry } from './inquiries/types.ts';

/** What's been typed about it so far. */
export interface Draft {
  where: string;
  problem: string;
  name: string;
  contact: string;
}

/** The last message: on its way, with the practice, or not sent. */
type Message =
  { is: 'sending' | 'failed' } | { is: 'sent'; inquiry: Inquiry } | null;

const YoursContext = createContext<{
  size: Size;
  setSize: (change: Partial<Size>) => void;
  draft: Draft | null;
  keepDraft: (draft: Draft | null) => void;
  message: Message;
  /** Sends one, and says whether it went. It goes on if the visitor leaves the page. */
  send: (inquiry: Inquiry) => Promise<boolean>;
  /** Clears the last one, for another. */
  startAgain: () => void;
  /** How far along the street the visitor had walked, in feet. */
  walked: number;
  keepWalked: (feet: number) => void;
} | null>(null);

/**
 * Keeps the visitor's own building, what they've typed about it, and where
 * they'd walked to on the street, from page to page.
 */
export function YoursProvider({ children }: { children: ReactNode }) {
  const [size, setWhole] = useState(FIRST_SIZE);
  const [draft, keepDraft] = useState<Draft | null>(null);
  const [walked, keepWalked] = useState(0);
  const [message, setMessage] = useState<Message>(null);
  const value = useMemo(
    () => ({
      size,
      setSize: (change: Partial<Size>) =>
        setWhole(before => ({ ...before, ...change })),
      draft,
      keepDraft,
      message,
      send: async (inquiry: Inquiry) => {
        setMessage({ is: 'sending' });
        try {
          await inquiries.send(inquiry);
          setMessage({ is: 'sent', inquiry });
          return true;
        } catch {
          setMessage({ is: 'failed' });
          return false;
        }
      },
      startAgain: () => {
        keepDraft(null);
        setMessage(null);
      },
      walked,
      keepWalked,
    }),
    [size, draft, message, walked]
  );
  return <YoursContext value={value}>{children}</YoursContext>;
}

export function useYours() {
  const held = useContext(YoursContext);
  if (!held) throw new Error('useYours needs a YoursProvider around it');
  return held;
}
