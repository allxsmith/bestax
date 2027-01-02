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
import { useDegreeWords } from '../data/settings';
import { apply, inverse, needed, withoutUnlocking } from './changes';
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

/** The later of two moments. The same minute keeps the one it had. */
const later = (was: Date, at: Date) =>
  at.getTime() - was.getTime() >= 60_000 ? at : was;

const wordsOf = (error: unknown) =>
  error instanceof Error ? error.message : 'The house didn’t answer.';

export function HomeProvider({ children }: { children: ReactNode }) {
  const [day, setDay] = useState<Day | null>(null);
  const [now, setNow] = useState(() => hub.now());
  const [trouble, setTrouble] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const { routines, tonight } = useRoutines();
  const inUnit = useDegreeWords();
  const homeRef = useRef<Home | null>(null);

  useEffect(() => {
    let isOver = false;
    let latest = 0;
    let isShown = false;
    let isLost = false;
    let again: ReturnType<typeof setTimeout> | undefined;
    const show = async (home: Home) => {
      const turn = ++latest;
      clearTimeout(again);
      homeRef.current = home;
      try {
        const next = await readDay(home);
        // A change that came while this was being read has its own on the way.
        if (isOver || turn !== latest) return;
        setDay(next);
        setNow(was => later(was, home.at));
        isShown = true;
        isLost = false;
      } catch (error) {
        if (isOver || turn !== latest) return;
        if (!isShown) {
          setTrouble(wordsOf(error));
          return;
        }
        if (!isLost)
          toast.show({
            message: `${wordsOf(error)} What’s here may be old. Trying again.`,
            type: 'danger',
            duration: 8000,
          });
        isLost = true;
        again = setTimeout(() => void show(home), 10_000);
      }
    };
    hub.read().then(show, (error: unknown) => {
      if (!isOver) setTrouble(wordsOf(error));
    });
    const stop = hub.watch(home => void show(home));
    // The hours go by whether or not anything happens in the house.
    const tick = setInterval(() => {
      const at = hub.now();
      const { current } = homeRef;
      setNow(was => later(was, at));
      // A new day has a midnight and a history of its own.
      if (current && at.toDateString() !== current.at.toDateString())
        void show({ ...current, at });
    }, 15_000);
    return () => {
      isOver = true;
      stop();
      clearInterval(tick);
      clearTimeout(again);
    };
  }, [tries]);

  const run = useCallback<HomeState['run']>(
    async (changes, reason, { isQuiet = false } = {}) => {
      const before = homeRef.current;
      if (!before) return false;
      const wanted = needed(before, changes);
      if (!wanted.length) {
        if (!isQuiet) toast.show({ message: 'It’s all that way already.' });
        return true;
      }
      const send = (sent: readonly Change[], why: Reason) =>
        hub.send(sent, why);
      try {
        await send(wanted, reason);
      } catch (error) {
        toast.show({ message: wordsOf(error), type: 'danger', duration: 8000 });
        return false;
      }
      if (!isQuiet) {
        const back = withoutUnlocking(inverse(before, wanted));
        toast.show({
          message: inUnit(reason.title),
          // It stays through a press elsewhere, since Undo is most wanted after one.
          dismissible: !back.length,
          actionText: back.length ? 'Undo' : undefined,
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
    [inUnit]
  );

  const state = useMemo<HomeState | null>(() => {
    if (!day) return null;
    const { midnight, today } = day;
    const home = now > day.home.at ? { ...day.home, at: now } : day.home;
    const plan = planOf(routines, tonight, home);
    const hourNow = hourOf(home.at);
    return {
      home,
      now: home.at,
      today,
      plan,
      run,
      houseAt: hour => {
        if (Math.abs(hour - hourNow) < 0.02) return home;
        if (hour > hourNow)
          return houseAhead(home, plan, atHour(home.at, hour));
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
  }, [day, now, routines, tonight, run]);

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
