import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import {
  EMPTY_CARD,
  TEST_CARDS,
  TestCardField,
  checkTestCard,
  lastFour,
  type CardProblems,
  type TestCard,
} from './blocks/test-card-field';

// The block on its own: adding a card to pay an invented bill. `?notice=off`
// leaves the notice out, as a page that already says it would.
const notice =
  new URLSearchParams(window.location.search).get('notice') !== 'off';

// The same numbers, worded for this page.
const cards: TestCard[] = TEST_CARDS.map(card => ({
  ...card,
  label:
    card.outcome === 'approved'
      ? 'Adds the card'
      : card.outcome === 'declined'
        ? 'Declined by the issuer'
        : 'Asks for a fresh check first',
}));

const SAID = {
  approved: ['success', 'Card ending {last} added.'],
  declined: ['danger', 'The issuer declined the card ending {last}.'],
  check: [
    'warning',
    'Confirm it is you before the card ending {last} is added.',
  ],
} as const;

export default function App() {
  const [card, setCard] = useState(EMPTY_CARD);
  const [problems, setProblems] = useState<CardProblems>({});
  const [said, setSaid] = useState<readonly [string, string]>();

  // The first field with a problem takes the focus once a check's messages
  // are drawn, so a screen reader says what went wrong and a keyboard is
  // already where the fix goes. The field's ids are its `id` and the name
  // of each part.
  const checkedRef = useRef(false);
  useEffect(() => {
    if (!checkedRef.current) return;
    checkedRef.current = false;
    const first = (['number', 'expiry', 'code'] as const).find(
      part => problems[part]
    );
    if (first) document.getElementById(`card-${first}`)?.focus();
  }, [problems]);

  const add = (event: FormEvent) => {
    event.preventDefault();
    const checked = checkTestCard(card, cards);
    checkedRef.current = true;
    setProblems(checked.problems);
    setSaid(
      checked.card
        ? [
            SAID[checked.card.outcome][0],
            SAID[checked.card.outcome][1].replace(
              '{last}',
              lastFour(checked.card.number)
            ),
          ]
        : undefined
    );
  };

  return (
    <Section>
      <Container>
        <Columns isCentered>
          <Column sizeTablet="8" sizeDesktop="6">
            <Box p="5">
              <Title as="h1" textSize="4">
                Add a debit card
              </Title>
              {said && (
                <PaleNotice
                  color={said[0] as 'success' | 'danger' | 'warning'}
                  role="status"
                >
                  {said[1]}
                </PaleNotice>
              )}
              <form noValidate onSubmit={add}>
                <TestCardField
                  id="card"
                  value={card}
                  onChange={next => {
                    setCard(next);
                    setSaid(undefined);
                  }}
                  problems={problems}
                  cards={cards}
                  notice={notice}
                />
                <Button type="submit" color="primary" mt="5">
                  Add card
                </Button>
              </form>
            </Box>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
