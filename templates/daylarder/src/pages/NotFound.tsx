import { Link } from 'react-router';
import { Button, Container, EmptyState } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/hooks';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Container className="page-width page-body">
      <EmptyState
        titleAs="h1"
        title="No page here"
        description="The address may be mistyped, or the circuit may have another name."
        py="6"
      >
        <Button as={Link} to="/" color="primary">
          Back to the overview
        </Button>
      </EmptyState>
    </Container>
  );
}
