/**
 * The house, for every page: as it is, as its day has gone, and as the
 * evening's routines will leave it. It reads from the hub and hears each
 * change, and `run` is the one way anything in the app changes the house.
 */
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Button,
  Center,
  EmptyState,
  Icon,
  Loader,
  toast,
} from '@allxsmith/bestax-bulma';
import {
  hub,
  type Change,
  type Happening,
  type Home,
  type Reason,
} from '../hub';
import { useRoutines } from '../data/routines';
import { apply, inverse, needed } from './changes';
import { HomeContext, type HomeState } from './context';
import { houseAhead, planOf } from './plan';
import { atHour, hourOf, midnightOf } from './time';

interface Day {
  home: Home;
  midnight: Home;
  /** Newest first. */
  today: Happening[];
}

async function readDay(home: Home): Promise<Day> {
  const from = midnightOf(home.at);
  const [midnight, today] = await Promise.all([
    hub.read(from),
    hub.history(from, home.at),
  ]);
  return { home, midnight, today };
}

const wordsOf = (error: unknown) =>
  error instanceof Error ? error.message : 'The house didn’t answer.';

export function HomeProvider({ children }: { children: ReactNode }) {
  const [day, setDay] = useState<Day | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const { routines, tonight } = useRoutines();
  const homeRef = useRef<Home | null>(null);

  useEffect(() => {
    let isOver = false;
    let latest = 0;
    const show = async (home: Home) => {
      const turn = ++latest;
      homeRef.current = home;
      try {
        const next = await readDay(home);
        // A change that came while this was being read has its own on the way.
        if (!isOver && turn === latest) setDay(next);
      } catch (error) {
        if (!isOver) setTrouble(wordsOf(error));
      }
    };
    hub.read().then(show, (error: unknown) => {
      if (!isOver) setTrouble(wordsOf(error));
    });
    const stop = hub.watch(home => void show(home));
    return () => {
      isOver = true;
      stop();
    };
  }, [tries]);

  const run = useCallback<HomeState['run']>(
    async (changes, reason, { isQuiet = false } = {}) => {
      const before = homeRef.current;
      if (!before) return false;
      const wanted = needed(before, changes);
      if (!wanted.length) return true;
      const send = (sent: readonly Change[], why: Reason) =>
        hub.send(sent, why);
      try {
        await send(wanted, reason);
      } catch (error) {
        toast.show({ message: wordsOf(error), type: 'danger', duration: 8000 });
        return false;
      }
      if (!isQuiet) {
        const back = inverse(before, wanted);
        toast.show({
          message: reason.title,
          // It stays through a press elsewhere, since Undo is most wanted after one.
          dismissible: false,
          actionText: 'Undo',
          actionType: 'warning',
          duration: 8000,
          onAction: () =>
            void send(back, {
              ...reason,
              title: `Undid “${reason.title}”`,
              because: 'Casey, in the app.',
            }).catch((error: unknown) =>
              toast.show({ message: wordsOf(error), type: 'danger' })
            ),
        });
      }
      return true;
    },
    []
  );

  const state = useMemo<HomeState | null>(() => {
    if (!day) return null;
    const { home, midnight, today } = day;
    const plan = planOf(routines, tonight, home);
    const now = hourOf(home.at);
    return {
      home,
      now: home.at,
      today,
      plan,
      run,
      houseAt: hour => {
        if (Math.abs(hour - now) < 0.02) return home;
        if (hour > now) return houseAhead(home, plan, atHour(home.at, hour));
        const at = atHour(home.at, hour);
        const past = today.filter(one => one.at <= at).reverse();
        return {
          ...apply(
            midnight,
            past.flatMap(one => one.changes)
          ),
          at,
        };
      },
    };
  }, [day, routines, tonight, run]);

  if (trouble && !day)
    return (
      <Center style={{ minHeight: '100vh' }}>
        <EmptyState
          titleAs="h1"
          icon={<Icon name="plug-circle-xmark" size="large" />}
          title="Can’t reach the house"
          description={trouble}
        >
          <Button
            color="primary"
            onClick={() => {
              setTrouble(null);
              setTries(count => count + 1);
            }}
          >
            Try again
          </Button>
        </EmptyState>
      </Center>
    );
  if (!day)
    return (
      <Center style={{ minHeight: '100vh' }}>
        <Loader aria-label="Reading the house" />
      </Center>
    );
  return <HomeContext value={state}>{children}</HomeContext>;
}
