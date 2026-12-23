import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

/**
 * Any address the magazine has no page for, and a story, section or
 * writer it doesn't have, so it names the browser tab itself.
 */
export function NotFound() {
  useTitle('Page not found');
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          icon={<Icon name="feather-pointed" />}
          title="This page was never written"
          titleAs="h1"
          description="The story may have moved, or the link has a typo. The front page has this week’s issue."
        >
          <EmptyState.Actions>
            <Button as={RouterLink} to="/" color="primary">
              <Icon name="house" />
              <span>Back to the front page</span>
            </Button>
            <Button as={RouterLink} to="/search">
              <Icon name="magnifying-glass" />
              <span>Search the archive</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
