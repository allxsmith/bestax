import { Link } from 'react-router';
import { Button, Container, EmptyState } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Container className="page-width page-top">
      <EmptyState
        titleAs="h1"
        title="No page here"
        description="The address may be mistyped, or the alert may have another number."
        py="6"
      >
        <Button as={Link} to="/" color="primary">
          Back to the last day
        </Button>
      </EmptyState>
    </Container>
  );
}
