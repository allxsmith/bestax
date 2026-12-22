import { useState } from 'react';
import {
  Block,
  Container,
  Flex,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  QrCard,
  SendLink,
  StoreButtons,
  type Store,
} from './blocks/app-download';

const STORES: Store[] = [
  { name: 'App Store', phone: 'iPhone' },
  { name: 'Google Play', phone: 'Android' },
];

/** Stands in for a mail server, which refuses one address. */
const send = async (email: string) => {
  await new Promise(done => setTimeout(done, 300));
  if (email.startsWith('refused@')) throw new Error('refused');
};

// Each piece on its own. The stores have no addresses here, so a button
// says which store it would open.
export default function App() {
  const [picked, setPicked] = useState('');
  const pick = (store: Store) => setPicked(store.name);
  return (
    <Section>
      <Container>
        <Title as="h1">Get the app</Title>
        <StoreButtons stores={STORES} onPick={pick} />
        <Block mt="4">
          <StoreButtons stores={STORES} size="small" onPick={pick} />
        </Block>
        <Paragraph role="status" mb="5">
          {picked && `This would open the ${picked}.`}
        </Paragraph>
        <Flex gap="4" flexWrap="wrap" alignItems="stretch">
          <QrCard
            value={window.location.href}
            title="On a computer?"
            text="Point your phone’s camera here to get the app."
          />
          <SendLink onSend={send} text="One email, and nothing else." />
        </Flex>
      </Container>
    </Section>
  );
}
