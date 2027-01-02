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
  Container,
  EmptyState,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { inTurn } from '../data/inTurn';
import { readAll, type Read } from '../data/saves';
import type { Alert, LogStore } from '../data/store';
import { WatchContext, type WatchValue } from './watching';

const UNSAVED =
  'We couldn’t tell if that saved, so this now shows what the store holds. If your change isn’t there, try it again in a moment.';

const UNKNOWN =
  'We couldn’t tell if that saved, and the store isn’t answering, so what’s here may not be what it holds.';

/**
 * Reads the store once and keeps the day. A change shows at once and is sent
 * to the store, one after another so the last one made is the last one saved,
 * and one that doesn't save is taken back.
 */
export function WatchProvider({
  store,
  children,
}: {
  store: LogStore;
  children: ReactNode;
}) {
  const [read, setRead] = useState<Read | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<WatchValue['said']>([]);

  // Only the last read asked for counts, as one from before a change would
  // take it back.
  const asked = useRef(0);
  const load = useCallback(() => {
    const turn = (asked.current += 1);
    readAll(store).then(
      next => {
        if (turn !== asked.current) return;
        setRead(next);
        setFailed(false);
      },
      () => {
        if (turn === asked.current) setFailed(true);
      }
    );
  }, [store]);
  useEffect(load, [load]);

  const save = useMemo(
    () =>
      inTurn(
        () => readAll(store),
        held => {
          if (held) setRead(held);
          setProblem(held ? UNSAVED : UNKNOWN);
        }
      ),
    [store]
  );
  const say = useCallback(
    (text: string) =>
      setSaid(last => [{ id: String(Number(last[0]?.id ?? 0) + 1), text }]),
    []
  );

  const value = useMemo<WatchValue | null>(() => {
    if (!read) return null;
    const change = (
      next: (now: Read) => Partial<Read>,
      text: string,
      send: () => Promise<unknown>
    ) => {
      setRead(now => now && { ...now, ...next(now) });
      setProblem(null);
      say(text);
      save(send);
    };
    const changeAlert = (id: string, next: Partial<Alert>) => (now: Read) => ({
      alerts: now.alerts.map(one =>
        one.id === id ? { ...one, ...next } : one
      ),
    });
    return {
      ...read,
      silent: read.days.filter(day => day.silence),
      said,
      say,
      problem,
      takeAlert: ({ id, had }, isTaken) =>
        change(
          changeAlert(id, { who: isTaken ? 'me' : had }),
          isTaken ? `You have ${id}.` : `You gave ${id} back.`,
          () => store.takeAlert(id, isTaken)
        ),
      closeAlert: ({ id }, ended) =>
        change(
          changeAlert(id, { ended }),
          ended === null ? `${id} is open again.` : `${id} is closed.`,
          () => store.closeAlert(id, ended)
        ),
      takeSilence: ({ id, name }, isTaken) =>
        change(
          now => ({
            taken: [
              ...now.taken.filter(one => one !== id),
              ...(isTaken ? [id] : []),
            ],
          }),
          isTaken ? `You have ${name}.` : `You gave ${name} back.`,
          () => store.takeSilence(id, isTaken)
        ),
    };
  }, [read, said, say, problem, store, save]);

  if (!value)
    return (
      <Container className="page-width">
        {hasFailed ? (
          <EmptyState
            titleAs="h1"
            title="The log store isn’t answering"
            description="That’s a silence too, so nothing here should be taken for calm."
            py="6"
          >
            <Button color="primary" onClick={load}>
              Try again
            </Button>
          </EmptyState>
        ) : (
          <Paragraph className="is-quiet" py="6" role="status">
            Reading the logs
          </Paragraph>
        )}
      </Container>
    );
  return <WatchContext value={value}>{children}</WatchContext>;
}
