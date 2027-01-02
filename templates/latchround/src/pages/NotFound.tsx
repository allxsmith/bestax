import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks.ts';

/** Any address without a page, and a finding the scans never had. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      className="wrap"
      size="large"
      icon={<Icon name="door-closed" />}
      title="Nothing at this address"
      titleAs="h1"
      description="It may have been closed since. The plan shows what last night’s scan reached."
    >
      <EmptyState.Actions>
        <Button as={Link} to="/" color="primary">
          Open the plan
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
