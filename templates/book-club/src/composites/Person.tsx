import { Avatar } from '@allxsmith/bestax-bulma';
import { MEMBERS, type Member } from '../content';
import { useMember } from '../club';

/** A member by name, or nothing for a name the club doesn't have. */
export const memberNamed = (name: string) =>
  MEMBERS.find(member => member.name === name);

/** "Tomás I.", the way members go by in public. */
export function shortName(name: string) {
  const words = name.trim().split(/\s+/);
  return words.length > 1
    ? `${words[0]} ${words[words.length - 1][0]}.`
    : words[0];
}

/**
 * The name a member's seat shows. One seat is the signed-in member's own,
 * and shows the name on their account.
 */
export function useNameOf() {
  const { signedIn, name } = useMember();
  return (member: Member | undefined, fallback = '') =>
    member?.you && signedIn && name ? name : (member?.name ?? fallback);
}

/** A member's initials on their color, as a picture nobody needs read out. */
export function Face({
  name,
  size = '48x48',
}: {
  /** The member's name in the club's list. */
  name: string;
  size?: '24x24' | '32x32' | '48x48' | '64x64';
}) {
  const member = memberNamed(name);
  const nameOf = useNameOf();
  return (
    <Avatar
      name={nameOf(member, name)}
      color={member?.tone ?? 'primary'}
      size={size}
      aria-hidden
    />
  );
}
