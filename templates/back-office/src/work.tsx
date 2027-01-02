import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { StatusRegion, toast, ToastContainer } from '@allxsmith/bestax-bulma';
import type { Office, OfficeService } from './office';
import { service } from './service';

/** The office every page reads, and the way each of them changes it. */
interface Work {
  office: Office;
  /** Says something to screen readers that the page shows another way. */
  say: (text: string) => void;
  /**
   * Sends a change, then says `done`. Gives back whether it went, and shows a
   * problem when it didn't. One that's still on its way isn't sent again.
   */
  send: (
    change: (to: OfficeService) => Promise<unknown>,
    done: string
  ) => Promise<boolean>;
}

const Context = createContext<Work | null>(null);

export function useWork() {
  const value = useContext(Context);
  if (!value) throw new Error('useWork needs a WorkProvider around it');
  return value;
}

/** The office as the service last gave it. */
function useOffice() {
  const [office, setOffice] = useState<Office>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const show = useCallback(
    (next: Office) =>
      setOffice(was => (was && was.revision > next.revision ? was : next)),
    []
  );

  useEffect(() => {
    let isOn = true;
    const stop = service.watch(show);
    service.read().then(
      first => isOn && show(first),
      () => isOn && setFailed(true)
    );
    return () => {
      isOn = false;
      stop();
    };
  }, [show, tries]);

  // Who waits for an office to be on the page, and for which.
  const [drawn, setDrawn] = useState(0);
  const drawsRef = useRef(0);
  const waitingRef = useRef<{ at: number; done: () => void }[]>([]);
  useEffect(() => {
    const were = waitingRef.current;
    waitingRef.current = were.filter(({ at }) => at > drawn);
    for (const { at, done } of were) if (at <= drawn) done();
  }, [drawn]);

  return {
    office,
    failed,
    again: useCallback(() => {
      setFailed(false);
      setTries(was => was + 1);
    }, []),
    /** Reads it again, and settles once the page shows it, so the focus can go to what's new. */
    refresh: useCallback(async () => {
      const now = await service.read();
      await new Promise<void>(done => {
        const at = (drawsRef.current += 1);
        waitingRef.current.push({ at, done });
        show(now);
        setDrawn(at);
      });
    }, [show]),
  };
}

/** What's on its way, by what it says once it's done. */
const going = new Set<string>();

/** Draws the page once there's an office to draw, and keeps it up with the service. */
export function WorkProvider({
  children,
  waiting,
}: {
  children: ReactNode;
  waiting: (state: { failed: boolean; again: () => void }) => ReactNode;
}) {
  const { office, failed, again, refresh } = useOffice();
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);

  const say = useCallback(
    (text: string) =>
      setSaid(was => [{ id: String(Number(was[0]?.id ?? 0) + 1), text }]),
    []
  );
  const send = useCallback<Work['send']>(
    async (change, done) => {
      // Pressed twice, it goes once.
      if (done && going.has(done)) return false;
      going.add(done);
      try {
        await change(service);
      } catch {
        toast.danger(
          'That didn’t go through. Nothing has changed, so try again.',
          { duration: 0, closable: true }
        );
        return false;
      } finally {
        going.delete(done);
      }
      // The pages show it before anything says it's done. The change went
      // even when this doesn't, and the watcher brings it later.
      try {
        await refresh();
      } catch {
        // As above.
      }
      say(done);
      return true;
    },
    [refresh, say]
  );

  const value = useMemo(
    () => (office ? { office, say, send } : null),
    [office, say, send]
  );
  return (
    <>
      <StatusRegion items={said} describe={({ text }) => text} />
      <ToastContainer />
      {value ? (
        <Context.Provider value={value}>{children}</Context.Provider>
      ) : (
        waiting({ failed, again })
      )}
    </>
  );
}
