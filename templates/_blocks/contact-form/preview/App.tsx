import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import {
  Column,
  Columns,
  Container,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { ContactForm, type ContactValues } from './blocks/contact-form';

const wait = () => new Promise(resolve => setTimeout(resolve, 300));

// A demo's send, which goes nowhere. A message that says "fail" doesn't send.
async function send({ message }: ContactValues) {
  await wait();
  if (/fail/i.test(message)) throw new Error('No answer');
  return { reference: 'KP-20418' };
}

// The block on its own, as an invented piano tuner's page.
export default function App() {
  const [cancels, setCancels] = useState(0);
  return (
    <MemoryRouter>
      <Section>
        <Container>
          <Columns>
            <Column>
              <ContactForm
                heading={
                  <Title as="h2" textSize="4" mb="0">
                    Ask for a tuning
                  </Title>
                }
                topic={{
                  label: 'What do you need?',
                  style: 'cards',
                  required: true,
                  options: [
                    {
                      value: 'tuning',
                      title: 'A tuning',
                      text: 'At home, about two hours.',
                      icon: 'music',
                    },
                    {
                      value: 'repair',
                      title: 'A repair',
                      text: 'Sticking keys, a buzz, a pedal.',
                      icon: 'screwdriver-wrench',
                    },
                  ],
                }}
                fields={[
                  {
                    name: 'day',
                    label: 'Day',
                    kind: 'date',
                    icon: 'calendar-day',
                    required: ['tuning'],
                    notPast: true,
                  },
                  {
                    name: 'town',
                    label: 'Town',
                    kind: 'text',
                    icon: 'location-dot',
                  },
                ]}
                foot="Only I read these."
                onSend={send}
                sent={{
                  title: ({ name }) => `Thanks, ${name.split(' ')[0]}.`,
                  text: ({ email }) =>
                    `I’ll write to ${email} within two days.`,
                  action: { label: 'Write another', icon: 'rotate-left' },
                }}
              />
            </Column>
            <Column>
              <ContactForm
                heading={
                  <>
                    <Title as="h2" textSize="4" mb="2">
                      Anything else?
                    </Title>
                    <Paragraph>Write to the shop.</Paragraph>
                  </>
                }
                topic={{
                  label: 'What’s it about?',
                  options: [
                    { value: 'bill', title: 'A bill' },
                    { value: 'other', title: 'Something else' },
                  ],
                }}
                initial={{ email: undefined, topic: 'gone' }}
                onCancel={() => setCancels(n => n + 1)}
                foot={cancels > 0 ? 'Cancelled' : undefined}
                optIn="Send me the shop’s letter, four times a year"
                isWide
                rows={3}
                onSend={async () => {
                  await wait();
                }}
                sent={{
                  action: { label: 'Back to the shop', icon: 'house', to: '/' },
                }}
              />
            </Column>
          </Columns>
        </Container>
      </Section>
    </MemoryRouter>
  );
}
