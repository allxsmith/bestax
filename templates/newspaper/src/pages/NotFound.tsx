import { Link } from 'react-router';
import { Button, EmptyState } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks';

export function NotFound() {
  useTitle('Page not found');
  return (
    <div className="page-width page-body">
      <EmptyState
        titleAs="h1"
        title="Stop press: no page here"
        description="The address may be mistyped, or the story may have moved."
        py="6"
      >
        <Button as={Link} to="/" color="primary">
          Back to the front page
        </Button>
      </EmptyState>
    </div>
  );
}
