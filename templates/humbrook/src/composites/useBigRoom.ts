import {
  useCalls,
  useTeam,
  useTeamTime,
  useTeamView,
  type TeamCall,
} from '../blocks/scripted-team';
import { BIG, actKey, partsOfKey, startsIn, type Act } from '../data/agenda';
import { ME } from '../data/script';

/**
 * Does something as a host of the big room. Each thing done goes by a name of
 * its own, so the same thing can be done again.
 */
export function useAct() {
  const { keep, getTime } = useTeam();
  return (act: Act) => {
    const name = `${Math.round(getTime()).toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    keep(actKey(BIG, name), act);
  };
}

/**
 * Whether the room has been split and isn't in its groups yet: whoever is
 * talking finishes first, and Mabry sends everyone off.
 */
export function useIsSplitting(call: TeamCall) {
  const { kept } = useTeamView();
  const last = kept.findLast(({ key, value }) => {
    const { kind, id } = partsOfKey(key);
    return kind === 'act' && id === call.id && (value as Act).does === 'split';
  });
  if (!last) return false;
  const until = call.breaks.at(-1)?.to ?? -Infinity;
  return (last.at - call.openedAt) / 1000 >= until;
}

/**
 * Who a planned call waits for, once it's due or someone has started it. It
 * opens when the call a knock took them to is over.
 */
export function useWaitsFor(plan: { id: string; at: number; who: string[] }) {
  const { kept } = useTeamView();
  const now = useTeamTime();
  const calls = useCalls();
  const isDue = now >= plan.at || startsIn(kept).has(plan.id);
  if (!isDue) return undefined;
  const taken = calls
    .filter(({ isKnock, isLive }) => isKnock && isLive)
    .flatMap(({ people }) => people.map(({ who }) => who));
  return plan.who.find(who => who !== ME && taken.includes(who));
}
