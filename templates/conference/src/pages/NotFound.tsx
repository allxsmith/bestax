import { Link as RouterLink } from 'react-router';
import { Button, EmptyState, Icon } from '@allxsmith/bestax-bulma';
import { Band } from '../blocks/marketing-kit';

export function NotFound() {
  return (
    <Band>
      <EmptyState
        icon={<Icon name="anchor" />}
        title="This page has sailed"
        titleAs="h1"
        description="The page you wanted isn’t on the program. It may have moved, or the link has a typo."
      >
        <EmptyState.Actions>
          <Button as={RouterLink} to="/" color="primary">
            <Icon name="house" />
            <span>Back to the home page</span>
          </Button>
          <Button as={RouterLink} to="/schedule">
            <Icon name="calendar-days" />
            <span>See the schedule</span>
          </Button>
        </EmptyState.Actions>
      </EmptyState>
    </Band>
  );
}
