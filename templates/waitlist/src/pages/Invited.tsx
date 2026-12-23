import { useParams } from 'react-router';
import { Block, Box } from '@allxsmith/bestax-bulma';
import { Join } from '../composites/Join';
import { Middle } from '../composites/Middle';
import { PageTitle } from '../composites/PageTitle';
import { PRODUCT } from '../content';
import { holderOf, nextGain } from '../line';

/** Where an invite link leads. It never says whose it is. */
export function Invited() {
  const { invite = '' } = useParams();
  const friend = holderOf(invite);
  const gain = friend ? nextGain(friend) : 0;
  return (
    <Middle>
      {friend ? (
        <PageTitle icon="envelope-open-text" title="A friend saved you a link">
          {PRODUCT.title} replays real traffic against your branch.{' '}
          {gain > 0
            ? `Join here and your friend moves up ${gain} places.`
            : 'Join here for an early invite.'}
        </PageTitle>
      ) : (
        <PageTitle icon="link-slash" title="We don’t know that invite link">
          Ask your friend to send it again, or join here without it. You get the
          same place in line either way.
        </PageTitle>
      )}
      <Block>
        <Box p="5">
          <Join invite={friend?.invite} isCentered />
        </Box>
      </Block>
    </Middle>
  );
}
