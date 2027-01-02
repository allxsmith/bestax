// Where everybody sits. Each team has a stretch of the one long table, filled
// along the top and then the bottom, with its empty chairs in the middle of
// the top where a path can reach them.
import { TEAM_IDS } from './opening';
import type { Job, Office, Person, TeamId } from './types';

/** How wide a seat is, and the gap between two teams. */
export const SEAT = 84;
const GAP = 18;

export interface Seat {
  key: string;
  x: number;
  isTop: boolean;
  team: TeamId;
  person?: Person;
  /** The job this chair is for, when it's empty or was until today. */
  job?: Job;
}
export interface Stretch {
  team: TeamId;
  x: number;
  width: number;
}

export function seatsOf({ people, jobs }: Pick<Office, 'people' | 'jobs'>) {
  const seats: Seat[] = [];
  const stretches: Stretch[] = [];
  let from = 0;
  for (const team of TEAM_IDS) {
    const chairs = jobs.filter(job => job.team === team);
    const sitting = people.filter(each => each.team === team && !each.chair);
    const many = chairs.length + sitting.length;
    // A path is three seats wide, so that's the least there is between two.
    const top = Math.max(Math.ceil(many / 2), chairs.length * 3);
    const bottom = Math.max(0, many - top);
    const width = Math.max(top, bottom, 2) * SEAT;
    const chairAt = new Map(
      chairs.map((job, at) => [
        Math.floor(((at + 0.5) * top) / chairs.length),
        job,
      ])
    );
    let next = 0;
    for (let at = 0; at < top; at += 1) {
      const job = chairAt.get(at);
      const person = job
        ? people.find(each => each.chair === job.id)
        : sitting[next++];
      if (!job && !person) continue;
      seats.push({
        key: job?.id ?? person!.id,
        x: from + at * SEAT + SEAT / 2,
        isTop: true,
        team,
        person,
        job,
      });
    }
    for (let at = 0; at < bottom; at += 1) {
      const person = sitting[next++]!;
      seats.push({
        key: person.id,
        x: from + (width - bottom * SEAT) / 2 + at * SEAT + SEAT / 2,
        isTop: false,
        team,
        person,
      });
    }
    stretches.push({ team, x: from, width });
    from += width + GAP;
  }
  return { seats, stretches, width: from - GAP };
}
