import { useTeam } from '../blocks/scripted-team';
import { BIG, actKey, type Act } from '../data/agenda';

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
