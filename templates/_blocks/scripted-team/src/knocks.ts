/**
 * Knocks: a call that opens with a reason and a length, and the three ways to
 * answer one. Now opens the call. In ten minutes, whoever was asked knocks
 * back then. In writing, it goes on in the messages. Like the rest of a visit
 * it's all worked out from the script, what visitors did and the time.
 */
import { typingTime } from './answers';
import { callPeople } from './call';
import { speakingTime } from './speech';
import type {
  CallScript,
  KnockAnswer,
  KnockAsk,
  PresenceState,
  SpokenLine,
  TeamKnock,
  TeamScript,
} from './types';
import type { VisitorMark } from './view';

/** How long a teammate takes to come to the door, in milliseconds. */
const TO_THE_DOOR = 5000;
/** What "in ten minutes" comes to. */
const IN_A_WHILE = 600_000;
/** How long a knock waits for a visitor the second time. */
const WAITS_AGAIN = 60_000;
/** How long after an answer a teammate starts to write. */
const TO_WRITE = 1500;

type Presence = readonly { who: string; at: number; state: PresenceState }[];

/** A knock with what becomes of it. Its times are milliseconds into the visit. */
interface PlannedKnock extends KnockAsk {
  id: string;
  from: string;
  at: number;
  /** When it waits no longer. */
  until: number;
  /** What it came to then. */
  state: Exclude<TeamKnock['state'], 'waiting' | 'held'>;
  /** While it's held, it waits without asking for anything. */
  heldAt?: number;
  releasedAt?: number;
  againAt?: number;
}

export interface KnockPlan {
  knocks: PlannedKnock[];
  /** The calls they open, and the script's own beside its first. */
  calls: CallScript[];
  /** What is written in answer to them. */
  messages: {
    id: string;
    channel: string;
    who: string;
    at: number;
    text: string;
    typingFrom: number;
  }[];
}

/** How a teammate answers, from what they're doing as the knock comes. */
function answerOf(
  script: TeamScript,
  calls: readonly CallScript[],
  presence: Presence,
  who: string,
  at: number
): KnockAnswer {
  const isTaken = calls.some(call => {
    const seconds = (script.start + at - call.openedAt) / 1000;
    const person = callPeople(call, seconds, []).find(one => one.who === who);
    return (
      person?.part === 'talking' ||
      // Someone listening who still has something to say stays for it.
      (person !== undefined &&
        call.lines.some(line => line.who === who && line.to > seconds))
    );
  });
  if (isTaken) return 'soon';
  const state =
    presence.findLast(one => one.who === who && one.at <= at)?.state ??
    script.people.find(person => person.id === who)?.state;
  return state === 'here' ? 'now' : 'writing';
}

/** The call a knock opens. It ends as it said it would, or as one of them leaves. */
function callOf(
  script: TeamScript,
  knock: Omit<PlannedKnock, 'at' | 'until' | 'state'>,
  opens: number,
  hello: readonly string[],
  marks: readonly VisitorMark[]
): CallScript {
  const { id, from, to, minutes } = knock;
  const full = minutes * 60;
  const left = marks
    .filter(
      ({ who, part }) =>
        part?.call === id && part.part === null && [from, to].includes(who)
    )
    .map(mark => Math.max(0, (mark.at - opens) / 1000));
  const teammate = script.doors?.[from] ? from : to;
  let at = 1.5;
  const lines: SpokenLine[] = hello.map((text, k) => {
    const line = {
      id: `${id}:hello-${k + 1}`,
      who: teammate,
      from: at,
      to: at + speakingTime(text),
      text,
    };
    at = line.to + 1;
    return line;
  });
  const bye = script.doors?.[teammate]?.bye;
  if (bye)
    lines.push({
      id: `${id}:bye`,
      who: teammate,
      from: full - 5,
      to: full - 1,
      text: bye,
      isFixed: true,
    });
  return {
    id,
    title: knock.reason,
    minutes,
    channel: knock.channel,
    isPrivate: knock.isPrivate,
    isKnock: true,
    openedBy: from,
    openedAt: script.start + opens,
    ends: Math.min(full, ...left),
    answers: script.replies[knock.writeIn],
    lines,
    moves: [from, to].map(who => ({ at: 0, who, part: 'talking' })),
    shares: [],
    hands: [],
    soundOnly: [],
  };
}

/**
 * Every knock there is or will be, the script's and the visitors', with the
 * calls they open. It goes through the visit in order, so each thing is settled
 * by what came before it, and someone in a call of two isn't anywhere else:
 * their own knock, and a call the script has them in, wait until it's over.
 */
export function planKnocks(
  script: TeamScript,
  main: CallScript,
  written: readonly CallScript[],
  presence: Presence,
  marks: readonly VisitorMark[],
  /** The call with what visitors say in it, asked for once as it opens. */
  hear: (call: CallScript) => CallScript
): KnockPlan {
  const plan: KnockPlan = { knocks: [], calls: [], messages: [] };
  const due: { at: number; run: () => void }[] = [];
  /** Each knock on a visitor's door, with what takes it back to ask again after. */
  const asking = new Map<PlannedKnock, (at: number, again: number) => void>();
  const then = (at: number, run: () => void) => {
    if (at < Infinity) due.push({ at, run });
  };
  const open = (call: CallScript) => plan.calls.push(hear(call));
  const calls = () => [main, ...plan.calls];
  const done = (id: string, ...does: string[]) =>
    marks.find(({ door }) => door?.knock === id && does.includes(door.does));

  /** Until when someone is busy talking in one of `these`, if they are. */
  const busyUntil = (
    who: string,
    at: number,
    these = calls()
  ): number | undefined => {
    const until = these
      .filter(call =>
        callPeople(call, (script.start + at - call.openedAt) / 1000, []).some(
          one => one.who === who && one.part === 'talking'
        )
      )
      .map(call => call.openedAt - script.start + call.ends * 1000);
    // On the way to the door is as good as there.
    const coming = plan.knocks
      .filter(
        knock =>
          knock.state === 'now' &&
          [knock.from, knock.to].includes(who) &&
          knock.at <= at &&
          at < knock.until
      )
      .map(knock => knock.until);
    const all = [...until, ...coming];
    return all.length ? Math.max(...all) : undefined;
  };

  const write = (
    { id, writeIn }: PlannedKnock,
    who: string,
    from: number,
    text?: string
  ) => {
    if (!text) return;
    const typingFrom = from + TO_WRITE;
    const at = typingFrom + typingTime(text);
    plan.messages.push({
      id: `${id}-written`,
      channel: writeIn,
      who,
      at,
      text,
      typingFrom,
    });
  };

  /** A knock on a visitor's door, and the one that follows "in ten minutes". */
  const onVisitor = (
    knock: KnockAsk & { id: string; from: string },
    at: number,
    waits: number,
    says: { soon?: string; writing?: string; missed?: string },
    hello: readonly string[],
    round = 1
  ) => {
    const busy = busyUntil(knock.from, at);
    if (busy !== undefined) {
      const later = busy + TO_THE_DOOR;
      then(later, () => onVisitor(knock, later, waits, says, hello, round));
      return;
    }
    const heldAt = done(knock.id, 'hold')?.at;
    const release = done(knock.id, 'release')?.at;
    const releasedAt =
      heldAt !== undefined && release !== undefined && release >= heldAt
        ? release
        : undefined;
    const gaveUp =
      (heldAt === undefined ? at : (releasedAt ?? Infinity)) + waits;
    const answer = done(knock.id, 'now', 'soon', 'writing');
    const isAnswered = answer && answer.at >= at && answer.at < gaveUp;
    const until = isAnswered ? answer.at : gaveUp;
    const state = isAnswered ? (answer.door?.does as KnockAnswer) : 'missed';
    const planned: PlannedKnock = {
      ...knock,
      at,
      heldAt,
      releasedAt,
      until,
      // Nobody is on their way to a visitor's door once they stand at it.
      state: 'missed',
    };
    plan.knocks.push(planned);
    asking.set(planned, (when, again) => {
      planned.until = when;
      planned.state = 'stopped';
      const id = `${knock.id.replace(/~\d+$/, '')}~${round + 1}`;
      // Once they're in the call, so the next knock waits for its end.
      then(again, () =>
        onVisitor({ ...knock, id }, again, waits, says, hello, round + 1)
      );
    });
    then(until, () => {
      // They found each other before it was answered.
      if (planned.state === 'stopped') return;
      planned.state = state;
      const { from } = planned;
      if (state === 'missed') write(planned, from, until, says.missed);
      else if (state === 'writing') write(planned, from, until, says.writing);
      else if (state === 'now')
        open(callOf(script, planned, until, hello, marks));
      else {
        planned.againAt = until + IN_A_WHILE;
        write(planned, from, until, says.soon);
        const again = planned.againAt;
        const id = `${knock.id.replace(/~\d+$/, '')}~${round + 1}`;
        then(again, () =>
          onVisitor(
            { ...knock, id },
            again,
            WAITS_AGAIN,
            says,
            hello,
            round + 1
          )
        );
      }
    });
  };

  /** A visitor's knock on a teammate's door. */
  const onTeammate = (
    ask: KnockAsk & { id: string },
    who: string,
    at: number
  ) => {
    const comes = at + TO_THE_DOOR;
    const stoppedAt = done(ask.id, 'stop')?.at;
    const state =
      busyUntil(ask.to, at) === undefined
        ? answerOf(script, calls(), presence, ask.to, at)
        : 'soon';
    const planned: PlannedKnock = {
      ...ask,
      from: who,
      at,
      until: comes,
      state,
    };
    plan.knocks.push(planned);
    const stop = (when: number) => {
      planned.until = when;
      planned.state = 'stopped';
    };
    if (stoppedAt !== undefined && stoppedAt < comes) {
      stop(stoppedAt);
      return;
    }
    const door = script.doors?.[ask.to];
    const hello = door ? [door.now] : [];
    if (state === 'writing') write(planned, ask.to, at, door?.writing);
    else if (state === 'now')
      then(comes, () => {
        // The visitor let them in first, so they're talking already.
        if (busyUntil(ask.to, comes) !== undefined) {
          stop(comes);
          return;
        }
        for (const other of plan.knocks)
          if (
            other.from === ask.to &&
            other.to === who &&
            other.until > comes
          ) {
            other.until = comes;
            other.state = 'stopped';
          }
        open(callOf(script, planned, comes, hello, marks));
      });
    else {
      write(planned, ask.to, at, door?.soon);
      const againAt = comes + IN_A_WHILE;
      if (stoppedAt !== undefined && stoppedAt < againAt) {
        stop(stoppedAt);
        return;
      }
      planned.againAt = againAt;
      const back = { ...ask, id: `${ask.id}~2`, from: ask.to, to: who };
      const says = { soon: door?.soon, writing: door?.writing };
      then(againAt, () =>
        onVisitor(back, againAt, WAITS_AGAIN, says, hello, 2)
      );
    }
  };

  /** A call the script has. It waits for whoever a knock has taken. */
  const onCall = (call: CallScript, at: number) => {
    const knocked = plan.calls.filter(({ isKnock }) => isKnock);
    const busy = call.moves
      .filter(({ part }) => part === 'talking')
      .map(({ who }) => busyUntil(who, at, knocked) ?? 0);
    const until = Math.max(0, ...busy);
    if (!until) {
      open({ ...call, openedAt: script.start + at });
      // Whoever it takes comes back to the door they stood at once it's over.
      for (const [knock, askAgain] of [...asking])
        if (knock.state !== 'stopped' && knock.at <= at && at < knock.until) {
          const joins = call.moves
            .filter(({ who, part }) => who === knock.from && part === 'talking')
            .map(move => move.at);
          if (joins.length) askAgain(at, at + Math.min(...joins) * 1000);
        }
    } else then(until + TO_THE_DOOR, () => onCall(call, until + TO_THE_DOOR));
  };

  for (const call of written) {
    const at = call.openedAt - script.start;
    then(at, () => onCall(call, at));
  }
  for (const { at, waits, says, lines, ...knock } of script.knocks ?? [])
    then(at * 1000, () =>
      onVisitor(knock, at * 1000, waits * 1000, says, lines)
    );
  const asked = marks
    .filter(({ knock }) => knock)
    .sort((a, b) => a.at - b.at || (a.key < b.key ? -1 : 1));
  for (const { knock, who, at } of asked)
    if (knock) then(at, () => onTeammate(knock, who, at));

  while (due.length) {
    const first = Math.min(...due.map(({ at }) => at));
    const [next] = due.splice(
      due.findIndex(({ at }) => at === first),
      1
    );
    next.run();
  }
  return plan;
}

/** The moments at which a knock changes. */
export const knockChanges = ({ knocks }: KnockPlan): number[] =>
  knocks.flatMap(({ at, until, heldAt, releasedAt }) =>
    [at, until, heldAt, releasedAt].filter(
      (time): time is number => time !== undefined && time < Infinity
    )
  );

/** The knocks `me` made or was there for, as they stand. */
export function knocksAt(
  script: TeamScript,
  plan: KnockPlan,
  me: string,
  now: number
): TeamKnock[] {
  const time = (at?: number) => (at === undefined ? at : script.start + at);
  return plan.knocks
    .filter(({ at, from, to }) => at <= now && [from, to].includes(me))
    .map(({ at, until, state, heldAt, releasedAt, againAt, ...ask }) => {
      const isOver = until <= now;
      const isHeld =
        heldAt !== undefined &&
        heldAt <= now &&
        (releasedAt === undefined || releasedAt > now);
      return {
        ...ask,
        at: script.start + at,
        state: isOver ? state : isHeld ? 'held' : 'waiting',
        answeredAt: isOver ? time(until) : undefined,
        againAt: isOver ? time(againAt) : undefined,
      };
    });
}
