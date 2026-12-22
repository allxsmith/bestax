import { useState } from 'react';
import { Container, Paragraph, Section, Title } from '@allxsmith/bestax-bulma';
import { InviteCard, JoinForm } from './blocks/waitlist';

const LINE = new Set(['ana@example.com']);

/** Adds an email to the list on this page, in a moment, as a server would. */
const join = async (email: string) => {
  await new Promise(done => setTimeout(done, 300));
  if (email.startsWith('error@')) throw new Error('No answer');
  if (LINE.has(email)) return 'already';
  LINE.add(email);
  return 'joined';
};

// The block on its own, for an invented bookshop's reading club that opens
// a few seats at a time.
export default function App() {
  const [joined, setJoined] = useState('');
  return (
    <Section>
      <Container breakpoint="tablet" isMax>
        <Title as="h1">The reading club’s next seats</Title>
        {joined ? (
          <>
            <Paragraph>You’re in line as {joined}.</Paragraph>
            <InviteCard
              link="https://fernhillbooks.example/club/ana-7f3a"
              text="Each friend who joins by your link moves you up ten places."
              friends={1}
              steps={[
                { label: '1 friend', text: 'up 10 places' },
                { label: '2 friends', text: 'up 20 places' },
                { label: '3 friends', text: 'the next seats' },
              ]}
            />
          </>
        ) : (
          <JoinForm
            note="One email when a seat is yours."
            alreadyText={email =>
              `We’ll write to ${email} when a seat is yours.`
            }
            onJoin={async email => {
              const answer = await join(email);
              if (answer === 'joined') setJoined(email);
              return answer;
            }}
          />
        )}
      </Container>
    </Section>
  );
}
