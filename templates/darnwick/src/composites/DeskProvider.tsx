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
import {
  SEVERITIES,
  team as teamNamed,
  type TeamId,
} from '../blocks/skelderby-world';
import { hoursOf, lateOf, lend, plan, usualOf, type Hours } from '../data/plan';
import { inTurn } from '../data/inTurn';
import { readAll, type Read } from '../data/saves';
import { together } from '../data/together';
import type { Tracker } from '../data/tracker';
import { hoursInWords, lateInWords } from '../data/write';
import { DeskContext, type DeskValue } from './desk';

const UNSAVED =
  'We couldn’t tell if that saved, so the plan now shows what the tracker holds. If your change isn’t there, try it again in a moment.';

const UNKNOWN =
  'We couldn’t tell if that saved, and the tracker isn’t answering, so the plan here may not be what it holds.';

/**
 * Reads the tracker once and keeps the plan. A change shows at once and is
 * sent to the tracker, one after another so the last one made is the last one
 * saved, and one that doesn't save is taken back.
 */
export function DeskProvider({
  tracker,
  children,
}: {
  tracker: Tracker;
  children: ReactNode;
}) {
  const [read, setRead] = useState<Read | null>(null);
  const [hasFailed, setFailed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [said, setSaid] = useState<DeskValue['said']>([]);

  // Only the last read asked for counts, as one from before a change would
  // take it back.
  const asked = useRef(0);
  const load = useCallback(() => {
    const turn = (asked.current += 1);
    readAll(tracker).then(
      next => {
        if (turn !== asked.current) return;
        setRead(next);
        setFailed(false);
      },
      () => {
        if (turn === asked.current) setFailed(true);
      }
    );
  }, [tracker]);
  useEffect(load, [load]);

  const save = useMemo(
    () =>
      inTurn(
        () => readAll(tracker),
        held => {
          if (held) setRead(held);
          setProblem(held ? UNSAVED : UNKNOWN);
        }
      ),
    [tracker]
  );

  const value = useMemo<DeskValue | null>(() => {
    if (!read) return null;
    const { teams, promises, usualPromises, history } = read;
    const fixes = read.fixes;
    const desk = { teams, promises, fixes: fixes.filter(fix => !fix.isDone) };
    const hours = hoursOf(teams);
    const usual = usualOf(teams);
    const say = (text: string) =>
      setSaid(last => [{ id: String(Number(last[0]?.id ?? 0) + 1), text }]);
    const change = (
      next: Partial<Read>,
      text: string,
      send: () => Promise<unknown>
    ) => {
      setRead(now => now && { ...now, ...next });
      setProblem(null);
      say(text);
      save(send);
    };
    const howLate = (after: Partial<typeof desk>, at = hours) =>
      `${lateInWords(lateOf(plan({ ...desk, ...after }, at)).length)}.`;
    const changeHours = (next: Hours, text: string) => {
      const moved = teams.filter(one => next[one.id] !== one.hours);
      change(
        { teams: teams.map(one => ({ ...one, hours: next[one.id] })) },
        `${text} ${howLate({}, next)}`,
        () => together(moved.map(one => tracker.setHours(one.id, next[one.id])))
      );
    };
    return {
      desk,
      fixes,
      history,
      usualPromises,
      hours,
      usual,
      jobs: plan(desk, hours),
      before: plan(desk, usual),
      isMoved: teams.some(one => one.hours !== one.usual),
      said,
      problem,
      setHours: (id: TeamId, next) =>
        changeHours(
          { ...hours, [id]: next },
          `${teamNamed(id).name} has ${hoursInWords(next)} a week.`
        ),
      lendHours: loan =>
        changeHours(
          lend(hours, loan),
          `${teamNamed(loan.from).name} lends ${teamNamed(loan.to).name} ${hoursInWords(loan.hours)}.`
        ),
      putHoursBack: () =>
        changeHours(usual, 'Every team is back to its usual hours.'),
      setPromise: (severity, days) => {
        const next = { ...promises, [severity]: days };
        change(
          { promises: next },
          `${severity} has ${days} days. ${howLate({ promises: next })}`,
          () => tracker.setPromise(severity, days)
        );
      },
      putPromisesBack: () => {
        const moved = SEVERITIES.filter(
          one => promises[one] !== usualPromises[one]
        );
        change(
          { promises: usualPromises },
          `The days are back as they were. ${howLate({ promises: usualPromises })}`,
          () =>
            together(
              moved.map(one => tracker.setPromise(one, usualPromises[one]))
            )
        );
      },
      markDone: (fix, isDone) => {
        const next = fixes.map(one =>
          one.id === fix.id ? { ...one, isDone } : one
        );
        change(
          { fixes: next },
          `${fix.id} is ${isDone ? 'done' : 'still to do'}. ${howLate({ fixes: next.filter(one => !one.isDone) })}`,
          () => tracker.markDone(fix.id, isDone)
        );
      },
    };
  }, [read, said, problem, tracker, save]);

  if (!value)
    return (
      <Container className="page-width">
        {hasFailed ? (
          <EmptyState
            titleAs="h1"
            title="The tracker isn’t answering"
            description="The plan is worked out from it, so there’s nothing to show yet."
            py="6"
          >
            <Button color="primary" onClick={load}>
              Try again
            </Button>
          </EmptyState>
        ) : (
          <Paragraph className="is-quiet" py="6" role="status">
            Reading the tracker
          </Paragraph>
        )}
      </Container>
    );
  return <DeskContext value={value}>{children}</DeskContext>;
}
