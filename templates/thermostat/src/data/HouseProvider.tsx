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
import { thermostat, type Change, type DayUse, type House } from '../stat';
import { apply } from '../stat/plan';
import { midnightOf } from '../stat/time';
import { yearBefore } from './energy';
import { HouseContext, type HouseState } from './house';

const wordsOf = (error: unknown) =>
  error instanceof Error ? error.message : 'The thermostat didn’t answer.';

/** Reads the house, hears each change to it, and hands it to every page. */
export function HouseProvider({ children }: { children: ReactNode }) {
  const [house, setHouse] = useState<House | null>(null);
  const [days, setDays] = useState<readonly DayUse[] | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  const houseRef = useRef<House | null>(null);
  /** Changes still on their way to the house. */
  const sendingRef = useRef(0);

  const show = useCallback((next: House) => {
    houseRef.current = next;
    setHouse(next);
  }, []);

  useEffect(() => {
    let isOver = false;
    const fail = (error: unknown) => {
      if (!isOver) setTrouble(wordsOf(error));
    };
    thermostat.read().then(next => {
      if (!isOver) show(next);
    }, fail);
    const stop = thermostat.watch(next => {
      // One that was asked for before a change would take it back off the page.
      const isOld = houseRef.current && next.at < houseRef.current.at;
      if (!sendingRef.current && !isOld) show(next);
    });
    return () => {
      isOver = true;
      stop();
    };
  }, [show, tries]);

  // The days are read again once there's a new one.
  const today = house && midnightOf(house.at).getTime();
  useEffect(() => {
    if (today === null) return;
    let isOver = false;
    const read = () => {
      const now = thermostat.now();
      return thermostat.days(yearBefore(now), now).then(list => {
        if (!isOver) setDays(list);
      });
    };
    read().catch((error: unknown) => {
      if (!isOver) setTrouble(wordsOf(error));
    });
    // The hour that's going by has used more since. What's here stays if it can't say.
    const tick = setInterval(() => void read().catch(() => {}), 600_000);
    return () => {
      isOver = true;
      clearInterval(tick);
    };
  }, [today, tries]);

  const send = useCallback(
    async (change: Change) => {
      const { current } = houseRef;
      if (current) show(apply(current, change));
      sendingRef.current += 1;
      let isSent = true;
      try {
        await thermostat.send(change);
      } catch (error) {
        isSent = false;
        toast.show({ message: wordsOf(error), type: 'danger', duration: 8000 });
      }
      sendingRef.current -= 1;
      // What it really holds now, once the last of them is through.
      if (!sendingRef.current)
        await thermostat.read().then(
          next => {
            if (!sendingRef.current) show(next);
          },
          () => {
            if (!isSent && current) show(current);
          }
        );
      return isSent;
    },
    [show]
  );

  const state = useMemo<HouseState | null>(
    () => (house && days ? { house, now: house.at, days, send } : null),
    [house, days, send]
  );

  if (house && days)
    return <HouseContext value={state}>{children}</HouseContext>;
  return (
    <Center style={{ minHeight: '100vh' }}>
      {trouble ? (
        <EmptyState
          titleAs="h1"
          icon={<Icon name="plug-circle-xmark" size="large" />}
          title="Can’t reach the thermostat"
          description={trouble}
        >
          <Button
            color="primary"
            onClick={() => {
              setTrouble(null);
              setTries(many => many + 1);
            }}
          >
            Try again
          </Button>
        </EmptyState>
      ) : (
        <Loader aria-label="Reading the thermostat" />
      )}
    </Center>
  );
}
