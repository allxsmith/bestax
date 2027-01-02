import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks.ts';

/** Any address without a page, and a place that isn't on the map. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <EmptyState
      className="wrap"
      size="large"
      icon={<Icon name="map-location-dot" />}
      title="Nothing at this address"
      titleAs="h1"
      description="The place may have been taken down since. The map shows the ones that are left."
    >
      <EmptyState.Actions>
        <Button as={Link} to="/" color="primary">
          Open the map
        </Button>
      </EmptyState.Actions>
    </EmptyState>
  );
}
