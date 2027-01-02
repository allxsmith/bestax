import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      icon={<Icon name="key" />}
      title="No key for this one"
      titleAs="h1"
      description="There’s no page at this address."
    >
      <Button as={Link} to="/" color="primary">
        Back to the vault
      </Button>
    </EmptyState>
  );
}
