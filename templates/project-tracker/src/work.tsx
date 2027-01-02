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
import type { Board, BoardService, Story } from './board';
import { service } from './service';

/** The board every page reads, and the way each of them changes it. */
interface Work {
  board: Board;
  /** Says something to screen readers that the page shows another way. */
  say: (text: string) => void;
  /**
   * Sends a change, then says `done`. Gives back whether it went, and shows a
   * problem when it didn't.
   */
  send: (
    change: (to: BoardService) => Promise<unknown>,
    done: string
  ) => Promise<boolean>;
}

const Context = createContext<Work | null>(null);

export function useWork() {
  const value = useContext(Context);
  if (!value) throw new Error('useWork needs a WorkProvider around it');
  return value;
}

/** What's inside a book, read again when the board changes. */
export function useStory(n: number) {
  const { board } = useWork();
  const [state, setState] = useState<{
    of: number;
    story?: Story;
    failed: boolean;
  }>({ of: n, failed: false });
  const askedRef = useRef(0);
  /** Reads it again, and settles once the page has it or says it couldn't. */
  const again = useCallback(async () => {
    const asked = (askedRef.current += 1);
    let story: Story | undefined;
    try {
      story = await service.story(n);
    } catch {
      // The page says so, with what it had before.
    }
    // A later answer is on its way.
    if (asked !== askedRef.current) return;
    setState(was => ({
      of: n,
      story: story ?? (was.of === n ? was.story : undefined),
      failed: !story,
    }));
  }, [n]);
  useEffect(() => {
    void again();
    return () => {
      askedRef.current += 1;
    };
  }, [again, board]);
  return {
    // Never another book's.
    story: state.of === n ? state.story : undefined,
    failed: state.of === n && state.failed,
    again,
  };
}

/** The board as the service last gave it. */
function useBoard() {
  const [board, setBoard] = useState<Board>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  // Numbers each board as it's asked for or sent, so an older one that comes
  // late never takes the place of a newer one.
  const askedRef = useRef(0);
  const shownRef = useRef(0);
  const show = useCallback((next: Board, asked: number) => {
    if (asked < shownRef.current) return;
    shownRef.current = asked;
    setBoard(next);
  }, []);

  useEffect(() => {
    let isOn = true;
    const stop = service.watch(next => show(next, (askedRef.current += 1)));
    service.list().then(
      first => isOn && setBoard(was => was ?? first),
      () => isOn && setFailed(true)
    );
    return () => {
      isOn = false;
      stop();
    };
  }, [show, tries]);

  // Who waits for a board to be on the page, and for which.
  const [drawn, setDrawn] = useState(0);
  const drawsRef = useRef(0);
  const waitingRef = useRef<{ at: number; done: () => void }[]>([]);
  useEffect(() => {
    const were = waitingRef.current;
    waitingRef.current = were.filter(({ at }) => at > drawn);
    for (const { at, done } of were) if (at <= drawn) done();
  }, [drawn]);

  return {
    board,
    failed,
    again: useCallback(() => {
      setFailed(false);
      setTries(was => was + 1);
    }, []),
    /** Reads it again, and settles once the page shows it, so the focus can go to what's new. */
    refresh: useCallback(async () => {
      const asked = (askedRef.current += 1);
      const now = await service.list();
      await new Promise<void>(done => {
        const at = (drawsRef.current += 1);
        waitingRef.current.push({ at, done });
        show(now, asked);
        setDrawn(at);
      });
    }, [show]),
  };
}

/** Draws the page once there's a board to draw, and keeps it up with the service. */
export function WorkProvider({
  children,
  waiting,
}: {
  children: ReactNode;
  waiting: (state: { failed: boolean; again: () => void }) => ReactNode;
}) {
  const { board, failed, again, refresh } = useBoard();
  const [said, setSaid] = useState<{ id: string; text: string }[]>([]);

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
    () => (board ? { board, say, send } : null),
    [board, say, send]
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
