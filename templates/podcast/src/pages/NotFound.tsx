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
 * Any address the show has no page for, and an episode it doesn't have, so
 * it names the browser tab itself.
 */
export function NotFound() {
  useTitle('Page not found');
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          icon={<Icon name="volume-xmark" />}
          title="This one faded out"
          titleAs="h1"
          description="The page may have moved, or the link has a typo. Every episode is still on the list."
        >
          <EmptyState.Actions>
            <Button as={RouterLink} to="/episodes" color="primary">
              <Icon name="list" />
              <span>All episodes</span>
            </Button>
            <Button as={RouterLink} to="/">
              <Icon name="house" />
              <span>Back to the home page</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
