import { Link as RouterLink } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { SearchButton } from '../blocks/site-search';
import { useTitle } from '../composites/useTitle';

/** Any address the docs have no page for. */
export function NotFound() {
  useTitle('Page not found');
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          icon={<Icon name="signs-post" />}
          title="This page has moved"
          titleAs="h1"
          description="Or it never was. Search for what you were after, or start from one of these."
        >
          <EmptyState.Actions>
            <SearchButton label="Search docs" />
            <Button as={RouterLink} to="/" color="primary">
              <Icon name="house" />
              <span>Docs home</span>
            </Button>
            <Button as={RouterLink} to="/guides/quick-start">
              <Icon name="rocket" />
              <span>Quick start</span>
            </Button>
            <Button as={RouterLink} to="/api/overview">
              <Icon name="code" />
              <span>API reference</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
