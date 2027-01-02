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
          icon={<Icon name="scroll" size="large" />}
          title="The paper’s blank here"
          description="The address may be old, or a letter out."
        >
          <Button as={Link} to="/" color="primary">
            Back to the thermostat
          </Button>
        </EmptyState>
      </Container>
    </Section>
  );
}
