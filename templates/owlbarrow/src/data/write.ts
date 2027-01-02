/** The sentences about alerts that the pages share. */
import { NOW, team, wd } from '../blocks/skelderby-world';
import { clock } from './day';
import type { Alert } from './store';

/** `3:12 AM` today, and `Sun 9:50 PM` before that. */
export const when = (time: Date) =>
  `${time.getUTCDate() === NOW.getUTCDate() ? '' : `${wd(time).slice(0, 3)} `}${clock(time)}`;

export const stateOf = ({ ended, who }: Alert) => {
  if (ended !== null) return 'Closed';
  return who ? 'Being looked at' : 'New';
};

export const holderOf = ({ ended, who }: Alert) => {
  if (who === 'me') return 'You have it';
  if (who) return team(who).name;
  return ended === null ? 'No one has it' : 'Nobody took it';
};

/** Whether nobody has looked at it yet. */
export const isFree = ({ ended, who }: Alert) => ended === null && !who;
