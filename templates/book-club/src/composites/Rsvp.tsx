import { Link, useLocation } from 'react-router';
import {
  Avatars,
  Button,
  Flex,
  Icon,
  Span,
  Strong,
  ToggleButton,
} from '@allxsmith/bestax-bulma';
import { MEMBERS, type Meeting } from '../content';
import { useMember } from '../club';
import { Face } from './Person';

/** The link to sign in and come back to this page. */
export function useSignInPath() {
  const { pathname, search } = useLocation();
  return `/sign-in?next=${encodeURIComponent(pathname + search)}`;
}

/** How many have finished the month's book, the signed-in member counted in. */
export function useFinished() {
  const { state } = useMember();
  const others = MEMBERS.filter(
    member => !member.you && member.reading === 100
  ).length;
  return others + (state.finished ? 1 : 0);
}

/** How many are coming to a meeting, the signed-in member counted in. */
export function useGoing(meeting: Meeting) {
  const { state } = useMember();
  const answer = state.rsvp[meeting.id];
  return {
    answer,
    going: (meeting.going ?? 0) + (answer === 'going' ? 1 : 0),
    maybe: (meeting.maybe ?? 0) + (answer === 'maybe' ? 1 : 0),
  };
}

/** The first few faces of who's coming, and the count in words. */
export function GoingLine({ meeting }: { meeting: Meeting }) {
  const { going, maybe } = useGoing(meeting);
  return (
    <Flex alignItems="center" gap="3" flexWrap="wrap">
      <Avatars size="32x32" spacing="sm">
        {MEMBERS.filter(member => !member.you)
          .slice(0, 6)
          .map(member => (
            <Face key={member.name} name={member.name} size="32x32" />
          ))}
      </Avatars>
      <Span textSize="7">
        <Strong>{going} going</Strong>, {maybe} maybe
      </Span>
    </Flex>
  );
}

/**
 * A member's answer to a meeting: a button that's pressed while they're
 * going. Signed out, it's the way to sign in and come back.
 */
export function RsvpButton({
  meeting,
  size,
  label = 'I’m going',
}: {
  meeting: Meeting;
  size?: 'small';
  label?: string;
}) {
  const { state, change, signedIn } = useMember();
  const signIn = useSignInPath();
  if (!signedIn) {
    return (
      <Button as={Link} to={signIn} size={size}>
        <Icon name="right-to-bracket" />
        <span>Sign in to RSVP</span>
      </Button>
    );
  }
  const going = state.rsvp[meeting.id] === 'going';
  return (
    <ToggleButton
      color="primary"
      size={size}
      pressed={going}
      onPressedChange={pressed =>
        change(member => {
          const rsvp = { ...member.rsvp };
          if (pressed) rsvp[meeting.id] = 'going';
          else delete rsvp[meeting.id];
          return { ...member, rsvp };
        })
      }
    >
      <Icon name={going ? 'check' : 'plus'} />
      <span>{label}</span>
    </ToggleButton>
  );
}
