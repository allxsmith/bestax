import { useState, type ReactNode } from 'react';
import {
  Block,
  Box,
  Cell,
  Container,
  Grid,
  Paragraph,
  Section,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleNotice } from './blocks/pale-tones';
import { Countdown, fromToday } from './blocks/countdown';

// Each target is set once, when the page loads, so the tiles count down
// from the same figures on every visit.
const DOORS = fromToday({ days: 183, hours: 9, minutes: 42 });
const WAVE = fromToday({ days: 112, hours: 4, minutes: 37 });
const BACK = fromToday({ hours: 0, minutes: 38 });
const SOON = fromToday({ minutes: 1.5 });
// A clock that stands still, for a picture that never changes.
const HELD = Date.UTC(2027, 0, 4, 9, 0);
// It counts its own reads on the window, for the browser test.
const heldNow = () => {
  const page = window as { heldReads?: number };
  page.heldReads = (page.heldReads ?? 0) + 1;
  return HELD;
};
// The width a card has on a 390px phone, where four large tiles must fit.
const PHONE_CARD = { maxWidth: 300 };
// Five milliseconds past a whole minute, as a date worked out from today's
// clock would be: the time to its next change is always five away.
const HELD_TO = new Date(HELD + 2 * 86_400_000 + 5 * 3_600_000 + 5);

function Sample({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Cell>
      <Title as="h2" textSize="6" mb="3">
        {title}
      </Title>
      {children}
    </Cell>
  );
}

// The block on its own: a conference's card, a waitlist's large tiles in a
// card as narrow as a phone gives one, a status page's hours to seconds, a
// countdown that runs out while you watch, and one on a clock that stands
// still.
export default function App() {
  const [opened, setOpened] = useState(0);
  return (
    <Section>
      <Container>
        <Title as="h1" textSize="4">
          Countdown
        </Title>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5}>
          <Sample title="In a box, with a heading">
            <Block data-sample="doors" style={PHONE_CARD}>
              <Countdown to={DOORS} boxed caps={false} label="Doors open in" />
            </Block>
          </Sample>
          <Sample title="Raised, in the code family, shrunk to fit a narrow card">
            <Box data-sample="wave" style={PHONE_CARD}>
              <Countdown
                to={WAVE}
                units={['days', 'hours', 'minutes', 'seconds']}
                labels={{ minutes: 'min', seconds: 'sec' }}
                size="large"
                tiles="raised"
                mono
                until="until the next wave opens"
              />
            </Box>
          </Sample>
          <Sample title="Flat, hours to seconds">
            <Block data-sample="back">
              <Countdown
                to={BACK}
                units={['hours', 'minutes', 'seconds']}
                tiles="flat"
                label="Back in about"
              />
            </Block>
          </Sample>
          <Sample title="Running out">
            <Block data-sample="soon">
              <Countdown
                to={SOON}
                units={['minutes', 'seconds']}
                label="Tickets open in"
                until="until tickets open"
                reached={
                  <PaleNotice color="success" mb="0">
                    Tickets are open.
                  </PaleNotice>
                }
                onReached={() => setOpened(count => count + 1)}
              />
              <Paragraph
                textSize="7"
                textColor="grey"
                mt="2"
                data-opened={opened}
              >
                onReached has run {opened} {opened === 1 ? 'time' : 'times'}.
              </Paragraph>
            </Block>
          </Sample>
          <Sample title="To no date at all">
            <Block data-sample="never">
              <Countdown to="not a date" />
            </Block>
          </Sample>
          <Sample title="Large, on a clock that stands still">
            <Block data-sample="held">
              <Countdown to={HELD_TO} now={heldNow} size="large" />
            </Block>
          </Sample>
        </Grid>
      </Container>
    </Section>
  );
}
