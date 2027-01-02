import { Link as RouterLink } from 'react-router';
import { Button, Container } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';

export const NotFound = () => (
  <Container className="page">
    <PageHead title="Nobody has built anything here">
      The address may have been cut short, or the page has moved.
    </PageHead>
    <Button as={RouterLink} to="/" color="primary">
      Back to the street
    </Button>
  </Container>
);
