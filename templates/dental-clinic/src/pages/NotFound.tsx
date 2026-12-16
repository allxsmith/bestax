import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

export function NotFound() {
  return (
    <Band>
      <EmptyState
        icon={<Icon name="tooth" />}
        titleAs="h1"
        title="We can't find that page"
        description="It may have moved. The home page has everything we offer."
      >
        <Button as={Link} to="/" color="primary">
          <Icon name="house" />
          <span>Back to the home page</span>
        </Button>
      </EmptyState>
    </Band>
  );
}
