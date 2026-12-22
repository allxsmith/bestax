// Calls, emails, notes and moves as the activity feed's events, with who did
// each in front of what they did.
import type { ActivityEvent } from '../blocks/activity-feed';
import { TODAY, type Activity, type Tone } from '../data/seed';
import { ago, shortDay } from '../dates';
import { KIND } from './Tags';
import { useCrm } from './useCrm';

const LOOK: Record<Activity['kind'], { icon: string; color: Tone }> = {
  ...KIND,
  move: { icon: 'arrow-right', color: 'info' },
  signed: { icon: 'file-signature', color: 'success' },
};

export function useFeed() {
  const { person, companyName } = useCrm();
  /** `withCompany` for a list of every company's, rather than one's own. */
  return (activities: Activity[], withCompany = false): ActivityEvent[] =>
    activities.map(a => {
      const day = a.day === TODAY ? (a.time ? '' : 'Today') : ago(a.day);
      const when = [
        // Past a week, the date says more than a count of days.
        /days ago/.test(day) ? shortDay(a.day) : day,
        a.time,
      ].filter(Boolean);
      return {
        id: a.id,
        ...LOOK[a.kind],
        title: a.title,
        detail: a.detail,
        time: [
          person(a.who),
          ...(withCompany ? [companyName(a.company)] : []),
          when.join(', '),
        ].join(' · '),
        dateTime: a.day,
      };
    });
}
