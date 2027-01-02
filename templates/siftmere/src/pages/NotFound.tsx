import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks.ts';

/** Any address without a page, and an alert that isn't in the report. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      className="wrap"
      size="large"
      icon={<Icon name="filter-circle-xmark" />}
      title="Nothing at this address"
      titleAs="h1"
      description="It may have been fixed since. The alerts that are left are in the bowl."
    >
      <EmptyState.Actions>
        <Button as={Link} to="/" color="primary">
          Open the sieves
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
