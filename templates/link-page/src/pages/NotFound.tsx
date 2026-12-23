import { Link as RouterLink } from 'react-router';
import { Box, Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { useTitle } from '../composites/useTitle';

export function NotFound() {
  useTitle('Page not found');
  return (
    <Box>
      <EmptyState
        icon={<Icon name="moon" />}
        title="Nothing out here but moths"
        titleAs="h1"
        description="This page isn’t here. It may have moved, or the link has a typo."
      >
        <Button as={RouterLink} to="/" color="primary" isRounded>
          Back to the links
        </Button>
      </EmptyState>
    </Box>
  );
}
