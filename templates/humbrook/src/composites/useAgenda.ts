// The agenda as the pages read it: the calls that were, the ones on now, and
// the ones planned.
import { useMemo } from 'react';
import {
  useCalls,
  useTeam,
  useTeamTime,
  useTeamView,
  type KeptThing,
} from '../blocks/scripted-team';
import { directWith } from '../data/direct';
import { BIG, absentKey, plansIn } from '../data/agenda';

export interface Entry {
  id: string;
  title: string;
  /** When it opens or did, in milliseconds since the epoch. */
  at: number;
  minutes: number;
  /** Where it's read, or nothing for one only its people can read. */
  channel: string;
  isPrivate: boolean;
  /** Who was asked, or who was in it. */
  who: string[];
  hosts: string[];
  state: 'over' | 'live' | 'next';
  isBig: boolean;
  /** Whether the visitor said they can't come. */
  isAbsent: boolean;
}

/** What's kept by a name, if it is. */
export const keptBy = (kept: readonly KeptThing[], key: string) =>
  kept.find(one => one.key === key)?.value;

/**
 * Every call the visitor may see, the earliest first. A live call changes
 * several times a second, and this only as one opens, ends or is planned.
 */
export function useAgenda(): Entry[] {
  const { script } = useTeam();
  const { kept } = useTeamView();
  const calls = useCalls().filter(({ canRead }) => canRead);
  const key = calls
    .map(({ id, isLive, members }) => `${id}:${isLive}:${members.length}`)
    .join(' ');
  return useMemo(() => {
    const plans = plansIn(kept);
    const isGuest = (id: string) =>
      script.people.find(person => person.id === id)?.isGuest ??
      !script.people.some(person => person.id === id);
    const held = calls.map((call): Entry => {
      const plan = plans.find(({ id }) => id === call.id);
      return {
        id: call.id,
        title: call.title ?? 'Private call',
        at: call.openedAt,
        minutes: call.minutes,
        channel: call.channel,
        isPrivate: call.isPrivate,
        who: plan?.who ?? call.members.filter(id => !isGuest(id)),
        hosts: plan?.hosts ?? [],
        state: call.isLive ? 'live' : 'over',
        isBig: call.id === BIG,
        isAbsent: false,
      };
    });
    const ahead = plans
      .filter(({ id }) => !held.some(one => one.id === id))
      .map((plan): Entry => ({
        ...plan,
        isPrivate: !plan.channel || directWith(plan.channel) !== undefined,
        state: 'next',
        isBig: plan.id === BIG,
        isAbsent: keptBy(kept, absentKey(plan.id)) === true,
      }));
    return [...held, ...ahead].sort((a, b) => a.at - b.at);
    // The key says what of the calls matters here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, kept, script]);
}

/** The time in the visit to the minute, for what changes no oftener. */
export function useMinute() {
  const time = useTeamTime();
  return time - (time % 60_000);
}
