import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

/** Any address the help center has no page for. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          icon={<Icon name="plane-circle-question" />}
          title="This page isn’t on the board"
          titleAs="h1"
          description="It may have moved, or the link has a typo. Search for your question, or start from the front page."
        >
          <EmptyState.Actions>
            <Button as={RouterLink} to="/" color="primary">
              <Icon name="house" />
              <span>Help home</span>
            </Button>
            <Button as={RouterLink} to="/search">
              <Icon name="magnifying-glass" />
              <span>Search help</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
