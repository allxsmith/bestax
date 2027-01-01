import { Link as RouterLink } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle.ts';

/** Any address without a page, and a van the depot doesn't have. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      size="large"
      icon={<Icon name="road-barrier" />}
      title="No page at this address"
      titleAs="h1"
      description="The van or the page may have been renamed. Every van is on the board."
    >
      <EmptyState.Actions>
        <Button as={RouterLink} to="/" color="primary">
          Open the board
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
