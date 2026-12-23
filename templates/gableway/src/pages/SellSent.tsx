import { Link, useNavigationType } from 'react-router';
import {
  Button,
  Container,
  Icon,
  Section,
  Strong,
} from '@allxsmith/bestax-bulma';
import { SentCard } from '../blocks/inquiry-form';
import { useValue, valuation } from '../stores';

/** What takes the form's place once a valuation is asked for. */
export function SellSent() {
  const asked = useValue(valuation);
  // The card takes focus when sending the form brought the visitor here, not
  // when they open or reload the page.
  const arrived = useNavigationType() !== 'POP';
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <SentCard
          takesFocus={arrived}
          title="Your valuation is on its way"
          next={[
            {
              icon: 'phone',
              title: 'Maren calls you',
              text: 'Within a working day, to set up a visit if you want one.',
            },
            {
              icon: 'house-user',
              title: 'A short visit',
              text: 'Thirty minutes to see what pictures would not show.',
            },
            {
              icon: 'file-signature',
              title: 'Your valuation',
              text: 'A price range, the sales it is based on, and what to fix first.',
            },
          ]}
          actions={
            <>
              <Button as={Link} to="/homes?for=buy" color="primary">
                <Icon name="house" />
                <span>See homes for sale</span>
              </Button>
              <Button as={Link} to="/agents/maren-okafor">
                <Icon name="handshake" />
                <span>Meet Maren</span>
              </Button>
            </>
          }
        >
          Maren Okafor would write it up for{' '}
          <Strong>{asked?.address ?? '22 Gull Street, Old Harbor'}</Strong> and
          send it to {asked?.email ?? 'sam.rivera@example.com'} within two
          working days. This is a demo, so nothing was sent.
        </SentCard>
      </Container>
    </Section>
  );
}
