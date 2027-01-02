import { Link } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/Page';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Section className="page">
      <Container>
        <EmptyState
          titleAs="h1"
          size="large"
          icon={<Icon name="door-closed" size="large" />}
          title="There’s no room here"
          description="The address may be old, or a letter out."
        >
          <Button as={Link} to="/" color="primary">
            Back to the house
          </Button>
        </EmptyState>
      </Container>
    </Section>
  );
}
