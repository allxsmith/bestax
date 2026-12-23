import { Link } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';

/** What a team, a game, a tournament or an article that doesn't exist shows. */
export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <Section>
      <Container>
        <EmptyState
          icon={<Icon name="hockey-puck" />}
          title={`We couldn't find that ${what}`}
          titleAs="h1"
          description="It may have moved when the season's schedule changed."
        >
          <Button as={Link} to="/" color="primary">
            Back to the home page
          </Button>
        </EmptyState>
      </Container>
    </Section>
  );
}
