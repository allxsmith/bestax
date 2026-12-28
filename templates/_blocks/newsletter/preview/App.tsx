import {
  Box,
  Container,
  Icon,
  Paragraph,
  Section,
  Stack,
  Title,
} from '@allxsmith/bestax-bulma';
import { NewsletterForm } from './blocks/newsletter';

/** Adds an address to the list, in a moment, as a server would. */
const join = async (email: string) => {
  await new Promise(done => setTimeout(done, 300));
  if (email.startsWith('error@')) throw new Error('No answer');
};

// The block on its own, for an invented bookshop: stacked in a card, and
// in a row.
export default function App() {
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <Title as="h1">New books, every Monday</Title>
        <Stack gap="5">
          <Box mb="0" data-testid="card">
            <Title as="h2" textSize="5" mb="2">
              The Monday list
            </Title>
            <NewsletterForm
              onJoin={join}
              text="What came in last week, in one short email."
              button={
                <>
                  <Icon name="paper-plane" />
                  <span>Subscribe</span>
                </>
              }
              thanks={email => `You’re on the list. Monday’s goes to ${email}.`}
            />
          </Box>
          <div data-testid="row">
            <Paragraph textSize="7" mb="2">
              One email when a signed copy comes in.
            </Paragraph>
            <NewsletterForm
              onJoin={join}
              layout="row"
              label="Your email for signed copies"
              button="Sign up"
              thanks={email => `You’re signed up as ${email}.`}
            />
          </div>
        </Stack>
      </Container>
    </Section>
  );
}
