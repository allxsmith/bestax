/** The calls of a visit at one moment, as one person's window may show them. */
import { callAt, callPeople } from './call';
import type { RaisedHand, TeamCall, TeamScript } from './types';
import { guestsIn, partsIn, type Timeline, type VisitorMark } from './view';

/** The hands visitors have up in one call. */
export const handsIn = (
  script: TeamScript,
  call: string,
  marks: readonly VisitorMark[]
): RaisedHand[] =>
  marks
    .filter(
      ({ isOn, reaction, edit, part, knock, door, decision, kept, hand }) =>
        isOn &&
        !reaction &&
        !edit &&
        !part &&
        !knock &&
        !door &&
        !decision &&
        kept === undefined &&
        (hand ?? script.call.id) === call
    )
    .map(({ who, at }) => ({ who, at: script.start + at }));

/** Each call that has opened by `at` milliseconds into the visit, oldest first. */
export function callsAt(
  script: TeamScript,
  timeline: Timeline,
  at: number,
  {
    me,
    marks,
    guests,
    isStill,
  }: {
    me: string;
    marks: readonly VisitorMark[];
    guests: readonly string[];
    isStill: boolean;
  }
): TeamCall[] {
  const isGuest = script.people.some(one => one.id === me && one.isGuest);
  return timeline.calls
    .filter(({ openedAt }) => openedAt <= script.start + at)
    .sort((a, b) => a.openedAt - b.openedAt)
    .map(call => {
      const { id, title, minutes, channel, openedBy, openedAt } = call;
      const { isPrivate = false, isKnock = false } = call;
      const seconds = (script.start + at - openedAt) / 1000;
      const parts = partsIn(script, id, marks, guests);
      const now = callAt(call, seconds, {
        isStill,
        parts,
        guests: guestsIn(script, id, guests),
        hands: handsIn(script, id, marks),
      });
      const joined = call.moves.filter(one => one.part && one.at <= seconds);
      const members = [...new Set([...joined, ...parts].map(({ who }) => who))];
      // A guest reads the calls they were asked into, whatever channel they're in.
      const isOpenToMe = isGuest
        ? guestsIn(script, id, [me]).length > 0
        : !isPrivate;
      const canRead = isOpenToMe || members.includes(me);
      const seen = {
        ...now,
        id,
        minutes,
        channel,
        openedBy,
        openedAt,
        isPrivate,
        isKnock,
        members,
        canRead,
      };
      if (canRead) {
        const shares = call.shares.filter(({ from }) => from <= now.seconds);
        const breaks = (call.breaks ?? []).filter(
          ({ from }) => from <= now.seconds
        );
        return { ...seen, title, shares, breaks };
      }
      // Who is in it and for how long, and nothing of why or what.
      const speaking = undefined;
      return {
        ...seen,
        lines: [],
        speaking,
        sharing: undefined,
        shares: [],
        breaks: [],
      };
    });
}

/** Whether someone is in a call `at` milliseconds into the visit, and how. */
export const partOf = (
  script: TeamScript,
  timeline: Timeline,
  at: number,
  id: string,
  who: string,
  marks: readonly VisitorMark[],
  guests: readonly string[]
) => {
  const call = timeline.calls.find(one => one.id === id);
  if (!call) return undefined;
  return callPeople(
    call,
    (script.start + at - call.openedAt) / 1000,
    guestsIn(script, id, guests),
    partsIn(script, id, marks, guests)
  ).find(person => person.who === who)?.part;
};
