import { Link } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="page">
      <EmptyState
        icon={<Icon name="signs-post" />}
        title="No path goes here"
        titleAs="h1"
        description="There’s no page at this address."
      >
        <Button as={Link} to="/" color="primary">
          Back to the plan
        </Button>
      </EmptyState>
    </div>
  );
}
