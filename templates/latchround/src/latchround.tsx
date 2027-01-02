import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  useLoaderData,
  useLocation,
  useRevalidator,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import { kept, withId } from './data/kept.ts';
import { NoScans } from './pages/Loading.tsx';
import { stops } from './reach.ts';
import {
  scanner,
  type Finding,
  type Key,
  type Next,
  type Room,
  type Scan,
} from './scanner.ts';

interface Loaded {
  rooms: Room[];
  keys: Key[];
  scans: Scan[];
  findings: Finding[];
  next: Next;
  /** Whether the scanner didn't answer this time, and this is what it said before. */
  isStale: boolean;
}

let last: Loaded | undefined;
/** Whether the scanner owes an answer, so the next page asks it again. */
let isOwed = false;

/** Reads the scanner before a page shows, and again after each change. */
export async function loadScanner(): Promise<Loaded> {
  try {
    const [rooms, keys, scans, findings, next] = await Promise.all([
      scanner.rooms(),
      scanner.keys(),
      scanner.scans(),
      scanner.findings(),
      scanner.next(),
    ]);
    last = { rooms, keys, scans, findings, next, isStale: false };
    isOwed = false;
    return last;
  } catch (error) {
    isOwed = true;
    if (last) return { ...last, isStale: true };
    throw error;
  }
}

/** How many reads a change has asked for that aren't done. */
let reads = 0;

/**
 * Only a change you make reads the scanner again, not each page you open. A
 * read that failed is tried again on the next page, and one that a new page
 * cut short still gets done.
 */
export const scannerReloads = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) =>
  isOwed || reads > 0 || currentUrl.href === nextUrl.href;

interface Latchround extends Loaded {
  /** Last night's scan. */
  lastNight: Scan;
  /** The keys you gave it to try it out. */
  given: string[];
  /** Those, and the ones it had. */
  tried: string[];
  setIsGiven: (key: string, isGiven: boolean) => void;
  ask: (isAsked: boolean) => Promise<void>;
  /** How many changes in a row the scanner didn't take. */
  failures: number;
  /** Whether you changed anything, and what puts it all as it was. */
  isChanged: boolean;
  startOver: () => Promise<void>;
}

const LatchroundContext = createContext<Latchround | null>(null);
const view = kept('latchround-given');

/** The app around a scanner that has run at least once. */
export function LatchroundProvider({ children }: { children: ReactNode }) {
  const loaded = useLoaderData<typeof loadScanner>();
  const [lastNight] = loaded.scans;
  return lastNight ? (
    <Provider loaded={loaded} lastNight={lastNight}>
      {children}
    </Provider>
  ) : (
    <NoScans />
  );
}

/** The plan, the keys you gave the scan, and what you can do with them. */
function Provider({
  loaded,
  lastNight,
  children,
}: {
  loaded: Loaded;
  lastNight: Scan;
  children: ReactNode;
}) {
  const { revalidate } = useRevalidator();
  const { rooms, keys, next } = loaded;
  const [givenIds, setGivenIds] = useState(view.read);
  const [failures, setFailures] = useState(0);
  // What failed on one page isn't told again on the next.
  const { key } = useLocation();
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setFailures(0);
  }
  const given = useMemo(
    () =>
      stops(rooms, keys, lastNight.keys)
        .map(({ key: { id } }) => id)
        .filter(id => givenIds.includes(id)),
    [rooms, keys, givenIds, lastNight]
  );
  const tried = useMemo(
    () => [...lastNight.keys, ...given],
    [lastNight, given]
  );

  const give = useCallback((ids: string[]) => {
    view.write(ids);
    setGivenIds(ids);
  }, []);
  const ask = useCallback(
    async (isAsked: boolean) => {
      try {
        await scanner.ask(isAsked);
        setFailures(0);
      } catch {
        setFailures(so => so + 1);
      }
      reads += 1;
      try {
        await revalidate();
      } finally {
        reads -= 1;
      }
    },
    [revalidate]
  );

  const value: Latchround = {
    ...loaded,
    lastNight,
    given,
    tried,
    setIsGiven: (id, isGiven) => give(withId(givenIds, id, isGiven)),
    ask,
    failures,
    isChanged: given.length > 0 || next.isAsked,
    startOver: async () => {
      give([]);
      if (next.isAsked) await ask(false);
    },
  };
  return <LatchroundContext value={value}>{children}</LatchroundContext>;
}

export function useLatchround() {
  const value = useContext(LatchroundContext);
  if (!value)
    throw new Error('useLatchround needs a LatchroundProvider above it');
  return value;
}
