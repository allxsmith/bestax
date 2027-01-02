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
import {
  inventory,
  type Inventory,
  type Place,
  type Point,
  type Way,
} from './inventory.ts';
import { walk, type Walk } from './walk.ts';

interface Loaded {
  places: Place[];
  ways: Way[];
  points: Point[];
  handed: string[];
  /** Whether the inventory didn't answer this time, and this is what it said before. */
  isStale: boolean;
}

let last: Loaded | undefined;
/** Whether the inventory owes an answer, so the next page asks it again. */
let isOwed = false;

/** Reads the inventory before a page shows, and again after each change. */
export async function loadInventory(): Promise<Loaded> {
  try {
    const [places, ways, points, handed] = await Promise.all([
      inventory.places(),
      inventory.ways(),
      inventory.points(),
      inventory.handed(),
    ]);
    last = { places, ways, points, handed, isStale: false };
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
 * Only a change you make reads the inventory again, not each page you open. A
 * read that failed is tried again on the next page, and one that a new page
 * cut short still gets done.
 */
export const inventoryReloads = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) =>
  isOwed || reads > 0 || currentUrl.href === nextUrl.href;

interface Gapmarsh extends Loaded {
  /** The gates you closed to try it out. */
  closed: Point[];
  setIsClosed: (point: string, isClosed: boolean) => void;
  openAll: () => void;
  /** The map as it stands, and with your gates closed. */
  asItIs: Walk;
  asTried: Walk;
  hand: Inventory['hand'];
  /** How many changes in a row the inventory didn't take, or not all of. */
  failures: number;
  /** Whether you changed anything, and what puts it all as it was. */
  isChanged: boolean;
  startOver: () => Promise<void>;
}

const GapmarshContext = createContext<Gapmarsh | null>(null);
const view = kept('gapmarsh-closed');

/** The map, the gates you closed on it, and what you can do with them. */
export function GapmarshProvider({ children }: { children: ReactNode }) {
  const loaded = useLoaderData<typeof loadInventory>();
  const { revalidate } = useRevalidator();
  const { places, ways, points, handed } = loaded;
  const [closedIds, setClosedIds] = useState(view.read);
  const [failures, setFailures] = useState(0);
  // What failed on one page isn't told again on the next.
  const { key } = useLocation();
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    setShownKey(key);
    setFailures(0);
  }
  const closed = useMemo(
    () => points.filter(({ id }) => closedIds.includes(id)),
    [points, closedIds]
  );
  const asItIs = useMemo(() => walk({ places, ways }), [places, ways]);
  const asTried = useMemo(
    () => walk({ places, ways }, closed),
    [places, ways, closed]
  );

  const close = useCallback((ids: string[]) => {
    view.write(ids);
    setClosedIds(ids);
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

  const value: Gapmarsh = {
    ...loaded,
    closed,
    setIsClosed: (point, isClosed) => close(withId(closedIds, point, isClosed)),
    openAll: () => close([]),
    asItIs,
    asTried,
    hand: (point, isHanded) => change([inventory.hand(point, isHanded)]),
    failures,
    isChanged:
      closed.length > 0 || points.some(({ id }) => handed.includes(id)),
    startOver: () => {
      close([]);
      return change(handed.map(id => inventory.hand(id, false)));
    },
  };
  return <GapmarshContext value={value}>{children}</GapmarshContext>;
}

export function useGapmarsh() {
  const value = useContext(GapmarshContext);
  if (!value) throw new Error('useGapmarsh needs a GapmarshProvider above it');
  return value;
}
