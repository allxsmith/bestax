import type { ReactNode } from 'react';
import type { Person } from './blocks/team-grid';
import { FORMATS, TYPES, type Coach } from './content';

/** A coach as the team grid shows one: `full` adds the whole of their card. */
export function coachPerson(coach: Coach, footer?: ReactNode): Person {
  const { color } = TYPES[coach.type];
  const teaches = coach.teaches.map(name => ({
    label: name,
    color: TYPES[FORMATS[name].type].color,
  }));
  return {
    id: coach.id,
    name: coach.name,
    role: coach.role,
    roleColor: color,
    avatar: { color, shade: 'soft', textColor: color, textShade: 'on-scheme' },
    ...(footer
      ? {
          meta: `Coaching here since ${coach.since}`,
          bio: coach.bio,
          groups: [{ label: 'Teaches', tags: teaches }],
          footer,
        }
      : { tags: teaches.slice(0, 2) }),
  };
}
