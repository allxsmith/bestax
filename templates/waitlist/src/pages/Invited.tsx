import { Navigate, useParams } from 'react-router';
import { Block, Box } from '@allxsmith/bestax-bulma';
import { Join } from '../composites/Join';
import { Middle } from '../composites/Middle';
import { PageTitle } from '../composites/PageTitle';
import { PRODUCT } from '../content';
import { PLACES_A_FRIEND, isInvite } from '../line';

/** Where an invite link leads. It never says whose it is. */
export function Invited() {
  const { invite = '' } = useParams();
  if (!isInvite(invite)) return <Navigate to="/#join" replace />;
  return (
    <Middle>
      <PageTitle icon="envelope-open-text" title="A friend saved you a link">
        {PRODUCT.title} replays real traffic against your branch. Join here and
        your friend moves up {PLACES_A_FRIEND} places.
      </PageTitle>
      <Block>
        <Box p="5">
          <Join invite={invite} isCentered />
        </Box>
      </Block>
    </Middle>
  );
}
