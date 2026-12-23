import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

export function NotFound() {
  return (
    <Band>
      <EmptyState
        icon={<Icon name="wind" size="large" />}
        color="primary"
        title="This page blew away"
        titleAs="h1"
        description="It may have moved, or the address has a slip in it."
      >
        <Button as={Link} to="/" color="primary">
          <Icon name="house" />
          <span>Back to the home page</span>
        </Button>
      </EmptyState>
    </Band>
  );
}
