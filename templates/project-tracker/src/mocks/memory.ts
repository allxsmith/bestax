import type { Board, BoardService, Place, Story, Thing } from '../board';
import { STAGE_NAMES } from '../reading';
import { firstName, many } from '../write';
import { nineBoats, stories } from './nineBoats';

/** As a server would, it takes a moment and can't be reached without a network. */
async function reach(after = 0) {
  // A test gives this, to hold an answer back for as long as it likes.
  const { holdService } = globalThis as { holdService?: () => Promise<void> };
  await holdService?.();
  if (after) await new Promise(done => setTimeout(done, after));
  if (!navigator.onLine) throw new Error('There’s no network');
}
const A_MOMENT = 120;

/**
 * A board with nothing behind it. It stands still on one morning, keeps what
 * you change, and starts over when the page is loaded again.
 */
export function inMemory(): BoardService {
  let board = nineBoats();
  let isFirst = true;
  const told = stories(board);
  const watchers = new Set<(board: Board) => void>();

  const publish = (next: Board) => {
    board = { ...next, revision: board.revision + 1 };
    for (const watcher of watchers) watcher(board);
  };
  const thingOf = (n: number) => {
    const thing = board.things.find(each => each.n === n);
    if (!thing) throw new Error(`Nothing has the number ${n}`);
    return thing;
  };
  const storyOf = (n: number) => told.get(n)!;
  const you = () =>
    firstName(board.people.find(({ id }) => id === board.you)!.name);
  const note = (n: number, what: string) => {
    const story = storyOf(n);
    told.set(n, {
      ...story,
      history: [
        { date: board.now.date, what: `${what}, by ${you()}` },
        ...story.history,
      ],
    });
  };

  /**
   * Days of work go on today. Days taken back, or put right, belong to the
   * last days that were worked.
   */
  const worked = (by: number, isToday: boolean) => {
    const { date } = board.now;
    const days = board.worked.map(each => ({ ...each }));
    if (by > 0 && (isToday || !days.length)) {
      const today = days.find(each => each.date === date);
      if (today) today.days += by;
      else days.push({ date, days: by });
    } else if (by > 0) days.at(-1)!.days += by;
    else
      for (const each of [...days].reverse()) {
        const off = Math.min(each.days, -by);
        each.days -= off;
        by += off;
      }
    // Taking back all of today's work leaves today as it began.
    return days.filter(each => each.date !== date || each.days > 0);
  };
  const doneOf = ({ stage, days, did }: Thing) =>
    stage === 'done' ? days : did;

  /** Puts changed things in place of the old ones, and counts what was done. */
  const changed = (next: Map<number, Thing>, isWork = true): Board => {
    let by = 0;
    let { finished } = board;
    const things = board.things.map(was => {
      const now = next.get(was.n);
      if (!now) return was;
      by += doneOf(now) - doneOf(was);
      if (now.stage !== was.stage)
        finished = [
          ...finished.filter(({ n }) => n !== now.n),
          ...(now.stage === 'done'
            ? [{ n: now.n, title: now.title, guess: now.days, took: now.days }]
            : []),
        ];
      else
        finished = finished.map(each =>
          each.n === now.n
            ? { ...each, title: now.title, guess: now.days }
            : each
        );
      return now;
    });
    return {
      ...board,
      things,
      finished,
      worked: by ? worked(by, isWork) : board.worked,
    };
  };

  return {
    async list() {
      // Only the first visit waits, so a change shows as soon as it's made.
      await reach(isFirst ? A_MOMENT : 0);
      isFirst = false;
      return board;
    },
    watch(onChange) {
      watchers.add(onChange);
      return () => watchers.delete(onChange);
    },
    async story(n) {
      await reach(A_MOMENT);
      thingOf(n);
      return storyOf(n);
    },

    async save({ n, ...draft }) {
      await reach();
      if (n !== undefined) {
        const was = thingOf(n);
        const now = { ...was, ...draft, did: Math.min(was.did, draft.days) };
        if (was.days !== now.days)
          note(n, `Size went from ${many(was.days, 'day')} to ${now.days}`);
        if (was.who !== now.who)
          note(
            n,
            `Handed to ${firstName(board.people.find(({ id }) => id === now.who)!.name)}`
          );
        if (was.days === now.days && was.who === now.who) note(n, 'Changed');
        publish(changed(new Map([[n, now]]), false));
        return n;
      }
      const next = Math.max(...board.things.map(thing => thing.n)) + 1;
      told.set(next, { about: '', steps: [], talk: [], history: [] });
      note(next, 'Written');
      publish({
        ...board,
        things: [
          ...board.things,
          { ...draft, n: next, did: 0, stage: 'todo', after: [] },
        ],
      });
      return next;
    },

    async move(ns, place: Place) {
      await reach();
      const next = new Map<number, Thing>();
      for (const n of ns) {
        const was = thingOf(n);
        const now: Thing = {
          ...was,
          ...(place.stage ? { stage: place.stage } : {}),
          ...(place.shelf === undefined ? {} : { shelf: place.shelf }),
        };
        if (was.stage === 'done' && now.stage !== 'done')
          // Something taken back out has at least a day left in it.
          now.did =
            place.did ??
            (now.stage === 'todo' ? 0 : Math.min(now.did, now.days - 1));
        const due = place.dues?.[n];
        if (due !== undefined) now.due = due;
        if (was.shelf !== now.shelf) {
          const shelf = board.shelves.find(({ id }) => id === now.shelf);
          if (
            shelf &&
            due === undefined &&
            (!now.due || now.due > shelf.ends || now.due < shelf.starts)
          )
            now.due = shelf.ends;
          note(
            n,
            shelf
              ? `Moved to the ${shelf.name.toLowerCase()}`
              : 'Took it off the shelf'
          );
        }
        if (was.stage !== now.stage)
          note(n, `Went to “${STAGE_NAMES[now.stage]}”`);
        next.set(n, now);
      }
      const after = changed(next);
      if (place.before === undefined) return publish(after);
      const moved = ns.map(n => after.things.find(thing => thing.n === n)!);
      const rest = after.things.filter(({ n }) => !ns.includes(n));
      const before = rest.findIndex(({ n }) => n === place.before);
      const at = before < 0 ? rest.length : before;
      publish({
        ...after,
        things: [...rest.slice(0, at), ...moved, ...rest.slice(at)],
      });
    },

    async finishDay(n) {
      await reach();
      const was = thingOf(n);
      if (was.stage === 'done') return;
      const did = was.did + 1;
      const isDone = did >= was.days;
      note(n, isDone ? 'Finished' : `${did} of ${many(was.days, 'day')} done`);
      publish(
        changed(
          new Map([
            [
              n,
              {
                ...was,
                did,
                stage: isDone
                  ? 'done'
                  : was.stage === 'todo'
                    ? 'doing'
                    : was.stage,
              },
            ],
          ])
        )
      );
    },

    async tick(n, step, isDone) {
      await reach();
      const story: Story = storyOf(n);
      told.set(n, {
        ...story,
        steps: story.steps.map((each, index) =>
          index === step ? { ...each, isDone } : each
        ),
      });
      publish({ ...board });
    },

    async say(n, text, file) {
      await reach();
      const story = storyOf(n);
      told.set(n, {
        ...story,
        talk: [
          ...story.talk,
          {
            who: board.you,
            date: board.now.date,
            text,
            ...(file ? { file: file.name } : {}),
          },
        ],
      });
      publish({ ...board });
    },
  };
}
