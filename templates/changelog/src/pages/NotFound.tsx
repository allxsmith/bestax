import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

/** Any address the changelog has no page for. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          icon={<Icon name="signs-post" />}
          title="This path stops here"
          titleAs="h1"
          description="The release may have another number, or the link has a typo."
        >
          <EmptyState.Actions>
            <Button as={RouterLink} to="/" color="primary">
              <Icon name="clock-rotate-left" />
              <span>All releases</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
