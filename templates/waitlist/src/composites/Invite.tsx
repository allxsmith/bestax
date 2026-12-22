import { Button, Buttons, CopyButton, Icon } from '@allxsmith/bestax-bulma';
import { InviteCard } from '../blocks/waitlist';
import { PRODUCT } from '../content';
import { MOST_FRIENDS, nextGain, placeAfter, waveOf, type Spot } from '../line';

/** The address someone's friends join by. */
export const inviteLink = (spot: Spot) => `${PRODUCT.site}/w/${spot.invite}`;

/** The card that shares a spot's link, and what three friends would do for it. */
export function Invite({ spot }: { spot: Spot }) {
  const link = inviteLink(spot);
  const words = `I’m in line for ${PRODUCT.title}, which replays real traffic against your branch. Join by my link and I get in sooner: ${link}`;
  const gain = nextGain(spot);
  const best = waveOf(placeAfter(spot, MOST_FRIENDS));
  // The last step names a wave only when friends still lead to a sooner one.
  const isSooner = best < waveOf(spot.place);
  const steps = Array.from({ length: MOST_FRIENDS }, (_, index) => {
    const friends = index + 1;
    const up =
      spot.moved + spot.place - placeAfter(spot, friends - spot.friends);
    return {
      label: friends === 1 ? '1 friend' : `${friends} friends`,
      text:
        friends <= spot.friends
          ? 'joined'
          : isSooner && friends === MOST_FRIENDS
            ? `wave ${best}`
            : `up ${up} places`,
    };
  });
  return (
    <InviteCard
      link={link}
      text={
        gain > 0
          ? `The next developer who joins with your link moves you up ${gain} places.${isSooner ? ` ${MOST_FRIENDS} friends put you in wave ${best}.` : ''}`
          : 'You’re as far up the line as friends can move you.'
      }
      friends={spot.friends}
      steps={steps}
    >
      <Buttons isCentered mt="5" mb="0">
        <Button
          as="a"
          size="small"
          href={`mailto:?subject=${encodeURIComponent(`Join me in line for ${PRODUCT.title}`)}&body=${encodeURIComponent(words)}`}
        >
          <Icon name="envelope" size="small" />
          <span>Email a friend</span>
        </Button>
        <CopyButton
          size="small"
          value={words}
          labels={{ copy: 'Copy an invite' }}
        />
      </Buttons>
    </InviteCard>
  );
}
