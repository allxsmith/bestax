import { Link as RouterLink } from 'react-router';
import { Button, Container } from '@allxsmith/bestax-bulma';
import { PageHead } from '../composites/PageHead.tsx';

export const NotFound = () => (
  <Container className="plain">
    <PageHead title="There’s nothing at the end of this pipe">
      The address may have been cut short, or the page has moved.
    </PageHead>
    <Button as={RouterLink} to="/" color="primary">
      See our prices
    </Button>
  </Container>
);
