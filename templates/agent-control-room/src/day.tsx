import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { StatusRegion, toast, ToastContainer } from '@allxsmith/bestax-bulma';
import type { AgentService, Day, History, Run } from './agents';
import { service } from './service';

/** The day every page reads, and the way each of them changes it. */
interface DayContext {
  day: Day;
  /**
   * Sends a change, then says `done` to screen readers. Gives back whether it
   * went, and shows a problem when it didn't.
   */
  send: (
    change: (to: AgentService) => Promise<unknown>,
    done: string
  ) => Promise<boolean>;
}

const Context = createContext<DayContext | null>(null);

export function useDay() {
  const value = useContext(Context);
  if (!value) throw new Error('useDay needs a DayProvider around it');
  return value;
}

/** Something a service gives once: what it gave, or that it failed. */
export interface Loaded<T> {
  value?: T;
  failed: boolean;
  again: () => void;
}

/**
 * Loads something, and loads it again when `version` changes, with the last
 * one still up meanwhile. What another `load` gave is never shown.
 */
function useLoaded<T>(load: () => Promise<T>, version = ''): Loaded<T> {
  const [state, setState] = useState<{
    of: typeof load;
    value?: T;
    failed: boolean;
  }>({ of: load, failed: false });
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let isOn = true;
    load().then(
      value => isOn && setState({ of: load, value, failed: false }),
      () =>
        isOn &&
        setState(before =>
          before.of === load && 'value' in before
            ? before
            : { of: load, failed: true }
        )
    );
    return () => {
      isOn = false;
    };
  }, [load, tries, version]);
  const again = useCallback(() => {
    setState({ of: load, failed: false });
    setTries(before => before + 1);
  }, [load]);
  return state.of === load
    ? { value: state.value, failed: state.failed, again }
    : { failed: false, again };
}

const getDay = () => service.list();
const getHistory = () => service.history();

/** The days before this one. */
export const useHistory = (): Loaded<History> => useLoaded(getHistory);

/** An agent's run today, loaded again with each `version`. Null when it hasn't run. */
export const useRun = (agentId: string, version: string): Loaded<Run | null> =>
  useLoaded(
    useCallback(() => service.run(agentId), [agentId]),
    version
  );

/** Draws the page once there's a day to draw, and keeps it up with the service. */
export function DayProvider({
  children,
  waiting,
}: {
  children: ReactNode;
  waiting: (loaded: Loaded<Day>) => ReactNode;
}) {
  const loaded = useLoaded(getDay);
  const [latest, setLatest] = useState<Day | null>(null);
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);
  useEffect(() => service.watch(setLatest), []);
  const day = latest ?? loaded.value;

  const send = useCallback<DayContext['send']>(async (change, done) => {
    try {
      await change(service);
    } catch {
      toast.danger(
        'That didn’t go through. Nothing has changed, so try again.',
        {
          duration: 0,
          closable: true,
        }
      );
      return false;
    }
    setSaid(before => [
      { id: String(Number(before[0]?.id ?? 0) + 1), text: done },
    ]);
    return true;
  }, []);

  const value = useMemo(() => (day ? { day, send } : null), [day, send]);
  return (
    <>
      <StatusRegion items={said} describe={({ text }) => text} />
      <ToastContainer />
      {value ? (
        <Context.Provider value={value}>{children}</Context.Provider>
      ) : (
        waiting(loaded)
      )}
    </>
  );
}
