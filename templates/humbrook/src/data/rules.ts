// What the visitor's plans, questions and doings in a call come to, for the
// team to work out with the rest of the visit.
import type {
  CallScript,
  EarlierMessage,
  TeamRules,
  TeamScript,
} from '../blocks/scripted-team';
import {
  BIG,
  accepts,
  callOfPlan,
  messagesOf,
  partsOfKey,
  plansIn,
  startsIn,
  type Act,
} from './agenda';
import { afterAct, bigRoom, type Tools } from './bigRoom';

/** When Mabry says in Dealers that the doors are open, in milliseconds after. */
const SAYS_SO = 4000;
/** How far ahead of the big room Greer is still kept by another call. */
const SOON_ENOUGH = 300_000;

export function rulesFor(
  script: Pick<
    TeamScript,
    'people' | 'channels' | 'replies' | 'call' | 'calls'
  >,
  me: string,
  tools: Tools
): TeamRules {
  const known = {
    people: script.people
      .filter(({ id, isGuest }) => id !== me && !isGuest)
      .map(({ id }) => id),
    channels: script.channels.map(({ id }) => id),
    guests: script.people.filter(one => one.isGuest).map(({ id }) => id),
  };
  const nameOf = (id: string) =>
    script.people.find(person => person.id === id)?.first ?? id;
  const first = nameOf(me);

  return {
    accepts: thing => accepts(thing, known),
    adds: (kept, label) => {
      const starts = startsIn(kept);
      const calls: CallScript[] = [];
      // The team's other calls, later by as much as the label one ran over.
      const late = (label.ends - script.call.ends) * 1000;
      const others = (script.calls ?? []).map(call =>
        call.afterCall ? { ...call, openedAt: call.openedAt + late } : call
      );
      const busy = [label, ...others];
      const messages: EarlierMessage[] = messagesOf(kept, nameOf);
      const due = plansIn(kept)
        .map(plan => {
          const early = starts.get(plan.id) ?? Infinity;
          // One planned for a minute that passed meanwhile opens at once.
          const at = Math.max(plan.at, plan.plannedAt ?? 0);
          return { plan, early, openedAt: Math.min(at, early) };
        })
        .sort((a, b) => a.openedAt - b.openedAt);
      for (const { plan, early, openedAt } of due) {
        if (plan.id !== BIG) {
          calls.push(
            callOfPlan(plan, {
              openedAt,
              others: [...busy, ...calls],
              replies: script.replies[plan.channel],
              first,
              speakingTime: tools.speakingTime,
            })
          );
          continue;
        }
        // Greer comes once the calls already on the go are done.
        const over = Math.max(
          ...busy
            .filter(call => call.moves.some(({ who }) => who === 'greer'))
            .filter(call => call.openedAt < openedAt + SOON_ENOUGH)
            .map(call => call.openedAt + call.ends * 1000)
        );
        calls.push(bigRoom(openedAt, (over - openedAt) / 1000 + 8, tools));
        messages.push({
          id: `${BIG}-open`,
          channel: plan.channel,
          who: 'mabry',
          at: openedAt + SAYS_SO,
          text:
            early < plan.at
              ? 'The doors are open early for the dealers’ questions. Come in, or read along here.'
              : 'The doors are open for the dealers’ questions. Come in, or read along here.',
        });
      }
      return { calls, messages };
    },
    during: (call, { key, value }, seconds) => {
      const { kind, id } = partsOfKey(key);
      if (kind !== 'act' || id !== call.id) return call;
      const next = afterAct(call, value as Act, seconds, tools);
      return {
        ...next,
        lines: next.lines.map(line => ({
          ...line,
          text: line.text.replaceAll('{name}', first),
        })),
      };
    },
  };
}
