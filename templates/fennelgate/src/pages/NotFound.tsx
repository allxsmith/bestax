import { Link as RouterLink } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle.ts';

/** Any address without a page, and a clinician the clinic doesn't have. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      size="large"
      icon={<Icon name="door-closed" />}
      title="No page at this address"
      titleAs="h1"
      description="The page may have been renamed. Every clinician is on the Today page."
    >
      <EmptyState.Actions>
        <Button as={RouterLink} to="/" color="primary">
          Open today
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
