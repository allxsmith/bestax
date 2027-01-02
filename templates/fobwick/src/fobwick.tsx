import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import {
  useLoaderData,
  useRevalidator,
  type ShouldRevalidateFunctionArgs,
} from 'react-router';
import { keyStore, type Key } from './keyStore.ts';
import { progressOf, type Progress } from './keys.ts';

interface Loaded {
  keys: Key[];
  done: Record<string, number>;
  /** Whether the key store didn't answer this time, and this is what it said before. */
  isStale: boolean;
}

let last: Loaded | undefined;

/** Reads the key store before a page shows, and again after each change. */
export async function loadKeys(): Promise<Loaded> {
  try {
    const [keys, done] = await Promise.all([keyStore.keys(), keyStore.done()]);
    last = { keys, done, isStale: false };
    return last;
  } catch (error) {
    if (last) return { ...last, isStale: true };
    throw error;
  }
}

/** How many reads a change has asked for that aren't done. */
let reads = 0;

/** Only a change reads the key store again, not each page you open. */
export const keysReload = ({
  currentUrl,
  nextUrl,
}: ShouldRevalidateFunctionArgs) =>
  reads > 0 || currentUrl.href === nextUrl.href;

interface Fobwick extends Loaded {
  progress: (key: Key) => Progress;
  setDone: (key: Key, steps: number) => Promise<void>;
  /** Whether the key store didn't take the last change. */
  hasFailed: boolean;
  /** Whether any step is done, and what puts every key back to none. */
  isStarted: boolean;
  startOver: () => Promise<void>;
}

const FobwickContext = createContext<Fobwick | null>(null);

/** The keys, how far along each one is, and the way to move it on. */
export function FobwickProvider({ children }: { children: ReactNode }) {
  const loaded = useLoaderData<typeof loadKeys>();
  const { revalidate } = useRevalidator();
  const [hasFailed, setHasFailed] = useState(false);
  const { keys, done } = loaded;
  const change = useCallback(
    async (changes: Promise<void>[]) => {
      const results = await Promise.allSettled(changes);
      setHasFailed(results.some(({ status }) => status === 'rejected'));
      reads += 1;
      try {
        await revalidate();
      } finally {
        reads -= 1;
      }
    },
    [revalidate]
  );
  const started = keys.filter(({ id }) => done[id]);
  const value: Fobwick = {
    ...loaded,
    progress: key => progressOf(key, done[key.id]),
    setDone: (key, steps) => change([keyStore.setDone(key.id, steps)]),
    hasFailed,
    isStarted: started.length > 0,
    startOver: () => change(started.map(({ id }) => keyStore.setDone(id, 0))),
  };
  return <FobwickContext value={value}>{children}</FobwickContext>;
}

export function useFobwick() {
  const value = useContext(FobwickContext);
  if (!value) throw new Error('useFobwick needs a FobwickProvider above it');
  return value;
}
