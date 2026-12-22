import { Link } from 'react-router';
import {
  Button,
  Container,
  EmptyState,
  Icon,
  Section,
} from '@allxsmith/bestax-bulma';

/** In place of an order, a return or a repair this browser doesn't hold. */
export function OrderMissing({ what = 'order' }: { what?: string }) {
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <EmptyState
          icon={<Icon name="box-open" size="large" />}
          color="primary"
          title={`We can’t find that ${what}`}
          titleAs="h1"
          description="This demo keeps them in the browser they were made in. Look it up by its number, or sign in to see the ones under your account."
        >
          <Button as={Link} to="/track" color="primary">
            Look it up
          </Button>
          <Button as={Link} to="/account/orders">
            See your orders
          </Button>
        </EmptyState>
      </Container>
    </Section>
  );
}
