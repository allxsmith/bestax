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
import type { Office, OfficeService } from './office';
import { service } from './service';

/** The office every page reads, and the way each of them changes it. */
interface Work {
  office: Office;
  /** Says something to screen readers that the page shows another way. */
  say: (text: string) => void;
  /**
   * Sends a change, then says `done`. Gives back whether it went, and shows a
   * problem when it didn't.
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

/** Draws the page once there's an office to draw, and keeps it up with the service. */
export function WorkProvider({
  children,
  waiting,
}: {
  children: ReactNode;
  waiting: (state: { failed: boolean; again: () => void }) => ReactNode;
}) {
  const [office, setOffice] = useState<Office>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);

  useEffect(() => {
    let isOn = true;
    const stop = service.watch(setOffice);
    service.read().then(
      first => isOn && setOffice(was => was ?? first),
      () => isOn && setFailed(true)
    );
    return () => {
      isOn = false;
      stop();
    };
  }, [tries]);

  // Tells `send` its change is on the page, so the focus can go to what's new.
  const [drawn, setDrawn] = useState<() => void>();
  useEffect(() => drawn?.(), [drawn]);

  const say = useCallback(
    (text: string) =>
      setSaid(was => [{ id: String(Number(was[0]?.id ?? 0) + 1), text }]),
    []
  );
  const send = useCallback<Work['send']>(
    async (change, done) => {
      try {
        await change(service);
      } catch {
        toast.danger(
          'That didn’t go through. Nothing has changed, so try again.',
          { duration: 0, closable: true }
        );
        return false;
      }
      // The pages show it before anything says it's done. The change went
      // even when this doesn't, and the watcher brings it later.
      try {
        const now = await service.read();
        await new Promise<void>(done => {
          setOffice(now);
          setDrawn(() => done);
        });
      } catch {
        // As above.
      }
      say(done);
      return true;
    },
    [say]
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
        waiting({
          failed,
          again: () => {
            setFailed(false);
            setTries(was => was + 1);
          },
        })
      )}
    </>
  );
}
