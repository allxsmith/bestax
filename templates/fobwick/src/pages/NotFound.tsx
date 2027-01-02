import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks.ts';

/** Any address without a page, and a key that isn't in the store. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      className="wrap"
      size="large"
      icon={<Icon name="key" />}
      title="Nothing hangs here"
      titleAs="h1"
      description="There’s no page or key at this address."
    >
      <EmptyState.Actions>
        <Button as={Link} to="/keys" color="primary">
          See all the keys
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
