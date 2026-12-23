import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Section>
      <Container>
        <EmptyState
          icon={<Icon name="cloud-moon" />}
          title="Nothing but fog here"
          titleAs="h1"
          description="This page isn’t here. It may have moved, or the link has a typo."
        >
          <Button as={RouterLink} to="/work" color="primary">
            See the photographs
          </Button>
        </EmptyState>
      </Container>
    </Section>
  );
}
