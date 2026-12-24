import { Link as RouterLink } from 'react-router';
import {
  Box,
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';
import { PageBand } from '../composites/PageBand';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <>
      <PageBand
        icon="terminal"
        path="exit 1"
        title="No such file or directory"
        text="This page isn’t here. It may have moved, or the link has a typo."
      />
      <Section>
        <Container>
          <Box>
            <EmptyState
              icon={<Icon name="magnifying-glass" />}
              title="Try one of these"
              titleAs="h2"
              description="The projects and the posts are both a short list."
            >
              <Button as={RouterLink} to="/projects" color="primary">
                See the projects
              </Button>
              <Button as={RouterLink} to="/writing">
                Read the posts
              </Button>
            </EmptyState>
          </Box>
        </Container>
      </Section>
    </>
  );
}
