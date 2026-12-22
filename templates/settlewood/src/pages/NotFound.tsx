import { Link } from 'react-router';
import { Box, Button, EmptyState } from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

export function NotFound() {
  return (
    <Band>
      <Box>
        <EmptyState
          icon="couch"
          titleAs="h1"
          title="Nothing to sit on here"
          description="That page isn't one of ours, or its order was placed in another browser."
        >
          <EmptyState.Actions>
            <Button as={Link} to="/" color="primary">
              See the sofa
            </Button>
            <Button as={Link} to="/delivery">
              Delivery and returns
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Box>
    </Band>
  );
}
