import { useState } from 'react';
import {
  Column,
  Columns,
  Container,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import {
  DonationForm,
  GiftReceipt,
  formatCents,
  type Donation,
  type GiftAmount,
  type Often,
} from './blocks/donation-form';

// The block on its own: giving to an invented library's reading room.
// `?often=once&dollars=40` starts it on a gift picked on another page.
const amounts: Record<Often, GiftAmount[]> = {
  once: [
    { dollars: 25, does: 'Buys two picture books', icon: 'book' },
    {
      dollars: 50,
      does: 'Runs a Saturday story hour',
      icon: 'book-open-reader',
      popular: true,
    },
    {
      dollars: 100,
      does: 'Rebinds ten worn books',
      icon: 'screwdriver-wrench',
    },
    { dollars: 1200, does: 'Adds a shelf with your name on it', icon: 'award' },
  ],
  month: [
    { dollars: 10, does: 'A new book every month', icon: 'book' },
    {
      dollars: 25,
      does: 'A story hour every other month',
      icon: 'book-open-reader',
      popular: true,
    },
    { dollars: 50, does: 'A story hour every month', icon: 'children' },
    { dollars: 100, does: 'Keeps the van on the road', icon: 'van-shuttle' },
  ],
};

const start = new URLSearchParams(window.location.search);
const often = start.get('often');

export default function App() {
  const [given, setGiven] = useState<Donation>();
  return (
    <Section>
      <Container>
        <Title as="h1">
          {given ? `Thank you, ${given.firstName}` : 'Give to the reading room'}
        </Title>
        {given ? (
          <Columns isMultiline>
            <Column size="full">
              <PaleNotice color="success" role="status">
                {`Given: ${formatCents(given.total)} from ${given.firstName}.`}
              </PaleNotice>
            </Column>
            <Column sizeTablet="half">
              <GiftReceipt
                donation={given}
                organization="Fernhollow Library"
                taxId="EIN 00-0000000"
              />
            </Column>
          </Columns>
        ) : (
          <DonationForm
            amounts={amounts}
            toward={["Where it's needed most", 'New books', 'The van']}
            minimum={5}
            reaches="the shelves"
            newsletter="Send me the library's letter, once a month"
            note="Change or stop a monthly gift any time from your receipt."
            receiptPrefix="FL"
            initial={{
              often: often === 'once' || often === 'month' ? often : undefined,
              dollars: Number(start.get('dollars')) || undefined,
            }}
            onSubmit={setGiven}
          />
        )}
      </Container>
    </Section>
  );
}
