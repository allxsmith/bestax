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
import { scanner, type Alert, type Package, type Scanner } from './scanner.ts';
import { isYours, sift, type Sifted } from './sift.ts';
import { SIEVES } from './sieves/index.ts';

interface Loaded {
  alerts: Alert[];
  packages: Package[];
  sent: string[];
  /** Whether the scanner didn't answer this time, and this is what it said before. */
  isStale: boolean;
}

let last: Loaded | undefined;
/** Whether the scanner owes an answer, so the next page asks it again. */
let isOwed = false;

/** Reads the scanner before a page shows, and again after each change. */
export async function loadScanner(): Promise<Loaded> {
  try {
    const [alerts, packages, sent] = await Promise.all([
      scanner.alerts(),
      scanner.packages(),
      scanner.sent(),
    ]);
    last = { alerts, packages, sent, isStale: false };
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

interface Siftmere extends Loaded, Sifted {
  /** The sieves out of your own view. */
  lifted: string[];
  setIsIn: (sieve: string, isIn: boolean) => void;
  putSievesBack: () => void;
  putBack: Scanner['putBack'];
  send: Scanner['send'];
  /** How many changes in a row the scanner didn't take, or not all of. */
  failures: number;
  /** Whether you changed anything, and what puts it all as it was. */
  isChanged: boolean;
  startOver: () => Promise<void>;
}

const SiftmereContext = createContext<Siftmere | null>(null);
const view = kept('siftmere-lifted');

/** The alerts, sorted by the sieves in your view, and what you can do with them. */
export function SiftmereProvider({ children }: { children: ReactNode }) {
  const loaded = useLoaderData<typeof loadScanner>();
  const { revalidate } = useRevalidator();
  const { alerts, sent } = loaded;
  const [lifted, setLifted] = useState(() =>
    view.read().filter(id => SIEVES.some(sieve => sieve.id === id))
  );
  const [failures, setFailures] = useState(0);
  // What failed on one page isn't told again on the next.
  const { key } = useLocation();
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setFailures(0);
  }
  const sifted = useMemo(() => sift(alerts, lifted), [alerts, lifted]);

  const lift = useCallback((ids: string[]) => {
    view.write(ids);
    setLifted(ids);
  }, []);
  const change = useCallback(
    async (changes: Promise<void>[]) => {
      const results = await Promise.allSettled(changes);
      const hasFailed = results.some(({ status }) => status === 'rejected');
      setFailures(so => (hasFailed ? so + 1 : 0));
      reads += 1;
      try {
        await revalidate();
      } finally {
        reads -= 1;
      }
    },
    [revalidate]
  );

  const yours = alerts.filter(isYours).map(({ id }) => id);
  const value: Siftmere = {
    ...loaded,
    ...sifted,
    lifted,
    setIsIn: (sieve, isIn) => lift(withId(lifted, sieve, !isIn)),
    putSievesBack: () => lift([]),
    putBack: (id, isBack) => change([scanner.putBack(id, isBack)]),
    send: (finding, isSent) => change([scanner.send(finding, isSent)]),
    failures,
    isChanged: lifted.length + yours.length + sent.length > 0,
    startOver: () => {
      lift([]);
      return change([
        ...yours.map(id => scanner.putBack(id, false)),
        ...sent.map(id => scanner.send(id, false)),
      ]);
    },
  };
  return <SiftmereContext value={value}>{children}</SiftmereContext>;
}

export function useSiftmere() {
  const value = useContext(SiftmereContext);
  if (!value) throw new Error('useSiftmere needs a SiftmereProvider above it');
  return value;
}
