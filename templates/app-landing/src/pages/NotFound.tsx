import { Link } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';

export function NotFound() {
  return (
    <Section size="medium">
      <Container>
        <EmptyState
          color="info"
          size="large"
          icon="droplet-slash"
          titleAs="h1"
          title="This page dried out"
          description="It may have moved when we tidied the help center. Try the home page, or search for what you were after."
        >
          <EmptyState.Actions>
            <Button as={Link} to="/" color="primary">
              <Icon name="house" />
              <span>Back home</span>
            </Button>
            <Button as={Link} to="/help">
              <Icon name="life-ring" />
              <span>Help center</span>
            </Button>
          </EmptyState.Actions>
        </EmptyState>
      </Container>
    </Section>
  );
}
