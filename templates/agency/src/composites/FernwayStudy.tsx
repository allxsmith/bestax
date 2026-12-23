import {
  Box,
  Cell,
  ColorSwatch,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart, LineChart } from '@allxsmith/bestax-charts';
import { ChartNote, ChartPanel } from '../blocks/chart-panel';
import { FERNWAY_APP_SHARE, FERNWAY_FIXES } from '../content';

const DID = [
  {
    icon: 'person-walking-luggage',
    title: 'Rode along',
    text: 'Two weeks on platforms and trains with riders and staff, timing every step of a booking.',
  },
  {
    icon: 'ticket',
    title: 'Tickets in two taps',
    text: 'Saved trips, a wallet ticket that works offline, and one tap to change a time.',
  },
  {
    icon: 'palette',
    title: 'A calmer brand',
    text: 'A signal indigo, a type family built for small screens, and plain words throughout.',
  },
];

/** Fernway's palette: its own colors, so they are written as they are, not taken from the scheme. */
const PALETTE = [
  ['Signal', '#4258FF'],
  ['Night line', '#000B5C'],
  ['Platform', '#66D1FF'],
  ['Lamp', '#FFB70F'],
  ['Paper', '#F3F4F6'],
];

/** The brief and what the studio did about it. */
export function FernwayStory() {
  return (
    <>
      <Section>
        <Container>
          <Columns isDesktop gap="6">
            <Column size="4">
              <Title as="h2" textSize="4">
                The challenge
              </Title>
            </Column>
            <Column>
              <Paragraph textSize="5" mb="4">
                Riders queued at the station because the old app took seven taps
                and a password reset to sell a ticket. Staff spent mornings
                fixing bookings by hand, and nobody at Fernway liked showing the
                app to anyone.
              </Paragraph>
              <Paragraph textSize="5">
                The brief was short: make buying a ticket the easiest part of
                the trip, and make the app feel like Fernway, not a form.
              </Paragraph>
            </Column>
          </Columns>
        </Container>
      </Section>
      <Section bgColor="scheme-main-bis">
        <Container>
          <Title as="h2" textSize="4" mb="5">
            What we did
          </Title>
          <Grid isFixed fixedCols={1} fixedColsDesktop={3} gap={3}>
            {DID.map((item, index) => (
              <Cell key={item.title}>
                <Box fullHeight mb="0">
                  <Flex alignItems="center" gap="3">
                    <Icon
                      name={item.icon}
                      radius="normal"
                      bgColor="primary"
                      backgroundColorShade="soft"
                      textColor="primary"
                      colorShade="on-scheme"
                    />
                    <Span
                      textSize="7"
                      textWeight="semibold"
                      textColor="grey"
                      aria-hidden="true"
                    >
                      0{index + 1}
                    </Span>
                  </Flex>
                  <Title as="h3" textSize="5" mt="4" mb="2">
                    {item.title}
                  </Title>
                  <Paragraph>{item.text}</Paragraph>
                </Box>
              </Cell>
            ))}
          </Grid>
        </Container>
      </Section>
    </>
  );
}

/** The ticket's design notes and its palette as swatches. */
export function FernwayPalette() {
  return (
    <>
      <Title as="h2" textSize="4" mb="3">
        The ticket, redrawn
      </Title>
      <Paragraph>
        Everything a rider needs on the platform, readable at arm’s length in
        bright sun, and nothing they don’t.
      </Paragraph>
      <Strong display="block" textSize="7" mt="5" mb="3">
        Palette
      </Strong>
      <Flex role="list" flexWrap="wrap" gap="4">
        {PALETTE.map(([name, hex]) => (
          <Span key={name} role="listitem">
            <ColorSwatch color={hex} label={name} size="large" />
            <Strong display="block" textSize="7" mt="1">
              {name}
            </Strong>
            <Span display="block" textSize="7" textColor="grey">
              {hex}
            </Span>
          </Span>
        ))}
      </Flex>
    </>
  );
}

/** What the launch moved, month by month: two charts of invented figures. */
export function FernwayCharts() {
  return (
    <Section>
      <Container>
        <Title as="h2" textSize="4" mb="2">
          Month by month
        </Title>
        <Paragraph mb="5">
          The new app reached riders in March 2026. Both lines turn there.
        </Paragraph>
        <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={3}>
          <Cell>
            <ChartPanel
              title="Tickets booked in the app"
              icon="mobile-screen"
              level="h3"
              figure="44%"
              figureLabel="of all tickets in June, up from 32%"
              fullHeight
            >
              <LineChart
                label="Share of Fernway tickets booked in the app, by month"
                description="The share held near 32 percent from October to February, then rose each month after the new app launched in March, to 44 percent in June."
                data={FERNWAY_APP_SHARE}
                dataKey="month"
                series={[
                  {
                    name: 'share',
                    label: 'Booked in the app',
                    color: 'primary',
                  },
                ]}
                unit="%"
                referenceLines={[{ x: 'Mar', label: 'New app' }]}
                height={240}
              />
              <ChartNote>
                October 2025 to June 2026. Invented figures, for this template.
              </ChartNote>
            </ChartPanel>
          </Cell>
          <Cell>
            <ChartPanel
              title="Bookings fixed by hand"
              icon="screwdriver-wrench"
              level="h3"
              figure="162"
              figureLabel="a week in June, down from 413"
              fullHeight
            >
              <BarChart
                label="Bookings station staff fixed by hand each week, by month"
                description="Staff fixed about 413 bookings a week from October to February. After the new app launched in March the count fell each month, to 162 a week in June."
                data={FERNWAY_FIXES}
                dataKey="month"
                series={[
                  { name: 'fixes', label: 'Fixed by hand', color: 'info' },
                ]}
                referenceLines={[{ x: 'Mar', label: 'New app' }]}
                height={240}
              />
              <ChartNote>
                A weekly average for each month. Invented figures, for this
                template.
              </ChartNote>
            </ChartPanel>
          </Cell>
        </Grid>
      </Container>
    </Section>
  );
}
