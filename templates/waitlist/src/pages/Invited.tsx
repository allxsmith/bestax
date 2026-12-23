import { Navigate, useParams } from 'react-router';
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
  if (!friend) return <Navigate to="/#join" replace />;
  const gain = nextGain(friend);
  return (
    <Middle>
      <PageTitle icon="envelope-open-text" title="A friend saved you a link">
        {PRODUCT.title} replays real traffic against your branch.{' '}
        {gain > 0
          ? `Join here and your friend moves up ${gain} places.`
          : 'Join here for an early invite.'}
      </PageTitle>
      <Block>
        <Box p="5">
          <Join invite={invite} isCentered />
        </Box>
      </Block>
    </Middle>
  );
}
