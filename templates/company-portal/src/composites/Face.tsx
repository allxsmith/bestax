import { Avatar } from '@allxsmith/bestax-bulma';
import { initialsOf, type Person } from '../data/people';
import { TeamFace } from '../scenes/team-face';

/** Someone's drawn face, or their initials on one of five colors. */
export function Face({ person, size = 40 }: { person: Person; size?: number }) {
  const initials = initialsOf(person);
  if (person.face)
    return (
      <span className="face" style={{ width: size, height: size }}>
        <TeamFace kind={person.face} still label="" />
      </span>
    );
  const tone = (initials.charCodeAt(0) + initials.charCodeAt(1)) % 5;
  return (
    <Avatar
      className={`face-letters is-tone-${tone}`}
      initials={initials}
      size={size}
      aria-hidden="true"
    />
  );
}
