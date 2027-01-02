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
import { ME, NOW } from '../blocks/skelderby-world';
import { headline, nameOf, nextOf } from '../data/passport';
import { inTurn } from '../data/inTurn';
import { readAll, type Read } from '../data/saves';
import type { Release, ReleaseStore, Stamp } from '../data/store';
import { ReleasingContext, type ReleasingValue } from './releasing';

const UNSAVED =
  'We couldn’t tell if that saved, so this now shows what the store holds. If your change isn’t there, try it again in a moment.';

const UNKNOWN =
  'We couldn’t tell if that saved, and the store isn’t answering, so what’s here may not be what it holds.';

/**
 * Reads the store once and keeps the releases. A change shows at once and is
 * sent to the store, one after another so the last one made is the last one
 * saved, and one that doesn't save is taken back.
 */
export function ReleaseProvider({
  store,
  children,
}: {
  store: ReleaseStore;
  children: ReactNode;
}) {
  const [read, setRead] = useState<Read | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<ReleasingValue['said']>([]);
  const [fresh, setFresh] = useState<string | null>(null);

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
          setFresh(null);
          setProblem(held ? UNSAVED : UNKNOWN);
        }
      ),
    [store]
  );

  const value = useMemo<ReleasingValue | null>(() => {
    if (!read) return null;
    const { checks, releases } = read;
    const say = (text: string) =>
      setSaid(last => [{ id: String(Number(last[0]?.id ?? 0) + 1), text }]);
    const change = (
      release: Release,
      next: (now: Release) => Release,
      text: (now: Release) => string,
      send: () => Promise<unknown>
    ) => {
      setRead(
        now =>
          now && {
            ...now,
            releases: now.releases.map(one =>
              one.id === release.id ? next(one) : one
            ),
          }
      );
      setProblem(null);
      say(text(next(release)));
      save(send);
    };
    const startOver = store.startOver?.bind(store);
    return {
      checks,
      releases,
      next: nextOf(checks, releases),
      fresh,
      said,
      problem,
      stamp: (release, { check, says, proof }) => {
        const stamp: Stamp = { check, by: ME.name, at: NOW, says, proof };
        setFresh(check);
        change(
          release,
          now => ({
            ...now,
            stamps: [...now.stamps.filter(one => one.check !== check), stamp],
          }),
          now => `Stamped. ${headline(checks, now)}.`,
          () => store.stamp(release.id, stamp)
        );
      },
      unstamp: (release, check) => {
        setFresh(null);
        change(
          release,
          now => ({
            ...now,
            stamps: now.stamps.filter(one => one.check !== check),
          }),
          now => `You took it back. ${headline(checks, now)}.`,
          () => store.unstamp(release.id, check)
        );
      },
      send: release => {
        setFresh(null);
        change(
          release,
          now => ({ ...now, left: NOW, sentBy: ME.name }),
          () => `${nameOf(release)} has left.`,
          () => store.send(release.id, NOW, ME.name)
        );
      },
      startOver:
        startOver &&
        (() => {
          setFresh(null);
          setProblem(null);
          // Read after it's saved, so the page shows what the store holds.
          save(() =>
            startOver()
              .then(() => readAll(store))
              .then(setRead)
          );
          say('The demo is back to how it was.');
        }),
    };
  }, [read, fresh, said, problem, store, save]);

  if (!value)
    return (
      <Container className="page-width">
        {hasFailed ? (
          <EmptyState
            titleAs="h1"
            title="The release store isn’t answering"
            description="Nothing can leave until it does, since nobody can see the stamps."
            py="6"
          >
            <Button color="primary" onClick={load}>
              Try again
            </Button>
          </EmptyState>
        ) : (
          <Paragraph className="is-quiet" py="6" role="status">
            Reading the passports
          </Paragraph>
        )}
      </Container>
    );
  return <ReleasingContext value={value}>{children}</ReleasingContext>;
}
