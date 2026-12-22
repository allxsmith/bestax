import { Button, Buttons, CopyButton, Icon } from '@allxsmith/bestax-bulma';
import { InviteCard } from '../blocks/waitlist';
import { PRODUCT, REWARDS } from '../content';
import { MOST_FRIENDS, PLACES_A_FRIEND, waveOf, type Spot } from '../line';

/** The address someone's friends join by. */
export const inviteLink = (spot: Spot) => `${PRODUCT.site}/w/${spot.key}`;

/** The card that shares a spot's link, and what three friends would do for it. */
export function Invite({ spot }: { spot: Spot }) {
  const link = inviteLink(spot);
  const words = `I’m in line for ${PRODUCT.title}, which replays real traffic against your branch. Join by my link and we both get in sooner: ${link}`;
  const best = waveOf(
    Math.max(1, spot.place - (MOST_FRIENDS - spot.friends) * PLACES_A_FRIEND)
  );
  const steps = REWARDS.map((step, index) =>
    index === REWARDS.length - 1 ? { ...step, text: `wave ${best}` } : step
  );
  return (
    <InviteCard
      link={link}
      text={`Every developer who joins with your link moves you up ${PLACES_A_FRIEND} places. ${MOST_FRIENDS} friends put you in wave ${best}.`}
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
