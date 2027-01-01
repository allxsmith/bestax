import { useState } from 'react';
import { RouterProvider, createBrowserRouter } from 'react-router';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  Container,
  DescriptionList,
  Section,
  Theme,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  LimitsDialog,
  NumberDialog,
  ReplaceDialog,
  TravelDialog,
  type TravelNotice,
} from './blocks/card-dialogs';
import { Callout, dollars, ending } from './blocks/fintech-kit';

// The dialogs on their own, for an invented bank's card, on a page with a
// color of its own. `?plain` gives them a card with less to it: no cash, no
// kinds of shop, one delivery speed, and its own words.
const plain = new URLSearchParams(window.location.search).has('plain');

const KINDS = [
  { id: 'travel', name: 'Travel' },
  { id: 'games', name: 'Games' },
  { id: 'gas', name: 'Gas' },
];
const REASONS = [
  {
    id: 'missing',
    title: "I can't find it",
    description: 'A new number, and the old one stops now',
    newNumber: true,
  },
  {
    id: 'cracked',
    title: "It's cracked",
    description: 'The same number on a new card',
    newNumber: false,
  },
];
const POST = [{ id: 'post', title: 'By post', description: 'Free' }];

interface Saved {
  monthly: number;
  perPurchase: number;
  cashDay?: number;
  blocked: string[];
}

function Card() {
  const [limits, setLimits] = useState<Saved>({
    monthly: 2500,
    perPurchase: 1000,
    ...(plain ? {} : { cashDay: 200 }),
    blocked: plain ? [] : ['games'],
  });
  const [open, setOpen] = useState<
    'limits' | 'replace' | 'travel' | 'number'
  >();
  const [trip, setTrip] = useState<TravelNotice>();
  const [said, setSaid] = useState('');
  const done = (words: string) => {
    setOpen(undefined);
    setSaid(words);
  };
  // What a template's API does: it refuses, or it keeps the change.
  const save = async (next: Saved) => {
    if (next.perPurchase > next.monthly) {
      throw new Error(
        "A single purchase can't be more than the month's limit."
      );
    }
    setLimits(next);
  };
  const [ordered, setOrdered] = useState('');
  const replace = async (order: { reason: string; speed: string }) =>
    setOrdered(`Ordered: ${order.reason}, ${order.speed}`);
  const shared = { onClose: () => setOpen(undefined), last4: '0002' };
  return (
    <Theme isRoot primaryH="262" primaryS="60%" primaryL="53%">
      <Section>
        <Container>
          <Columns isCentered>
            <Column sizeDesktop="half">
              {said && (
                <Callout
                  color="success"
                  icon="check"
                  role="status"
                  title={said}
                >
                  {ordered}
                </Callout>
              )}
              <Box p="5">
                <Title as="h1" textSize="4">
                  Card {ending('0002')}
                </Title>
                <DescriptionList mb="5">
                  <DescriptionList.Item
                    label="A month"
                    value={dollars(limits.monthly)}
                  />
                  <DescriptionList.Item
                    label="Each purchase"
                    value={dollars(limits.perPurchase)}
                  />
                  <DescriptionList.Item
                    label="Away"
                    value={
                      trip
                        ? `${trip.countries.join(', ')}, ${trip.from} to ${trip.to}`
                        : 'Not planned'
                    }
                  />
                </DescriptionList>
                <Buttons>
                  <Button color="primary" onClick={() => setOpen('limits')}>
                    Limits
                  </Button>
                  <Button onClick={() => setOpen('replace')}>
                    Replace the card
                  </Button>
                  <Button onClick={() => setOpen('travel')}>Travel</Button>
                  <Button onClick={() => setOpen('number')}>
                    Show the number
                  </Button>
                </Buttons>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>
      {open === 'limits' &&
        (plain ? (
          <LimitsDialog
            limits={limits}
            most={4000}
            intro="Purchases over a limit are refused."
            monthly={{ label: 'A month', hint: 'In demo dollars', min: 200 }}
            perPurchase={{ hint: 'In demo dollars', min: 10, step: 10 }}
            overMonthly="This can't be more than the month's."
            onSave={save}
            onSaved={() => done('Limits saved.')}
            onClose={() => setOpen(undefined)}
          />
        ) : (
          <LimitsDialog
            limits={limits}
            most={8000}
            kinds={KINDS}
            onSave={save}
            onSaved={() => done('Limits saved.')}
            onClose={() => setOpen(undefined)}
          />
        ))}
      {open === 'replace' &&
        (plain ? (
          <ReplaceDialog
            {...shared}
            reasons={REASONS}
            speeds={POST}
            moves="Your perks move to the new number."
            onReplace={replace}
            onSaved={() => done('A new card is on its way.')}
          />
        ) : (
          <ReplaceDialog
            {...shared}
            onReplace={replace}
            onSaved={() => done('A new card is on its way.')}
          />
        ))}
      {open === 'travel' && (
        <TravelDialog
          notice={trip}
          covers="It covers this card."
          countries={plain ? ['Norway', 'Peru'] : undefined}
          onSave={async notice => {
            if (!notice.from || !notice.to)
              throw new Error('Give the first and the last day.');
            setTrip(notice);
          }}
          onRemove={plain ? undefined : async () => setTrip(undefined)}
          onSaved={() => done('Trip saved.')}
          onClose={() => setOpen(undefined)}
        />
      )}
      {open === 'number' && (
        <NumberDialog
          title="The card's number"
          card={{ number: '0000 0000 0000 0002', expiry: '08/30', code: '000' }}
          onClose={() => setOpen(undefined)}
        />
      )}
    </Theme>
  );
}

// The dialogs load the page's figures again after a save, which takes a data
// router.
const router = createBrowserRouter([{ path: '*', Component: Card }], {
  basename: import.meta.env.BASE_URL,
});

export default function App() {
  return <RouterProvider router={router} useTransitions={false} />;
}
