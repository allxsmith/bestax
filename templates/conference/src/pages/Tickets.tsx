import { Link as RouterLink } from 'react-router';
import {
  Avatar,
  Box,
  Button,
  Card,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Link,
  Paragraph,
  Progress,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Band } from '../blocks/marketing-kit';
import { PageHead } from '../composites/PageHead';
import { TicketTiers } from '../composites/TicketTiers';
import { ToneTag, TrackTag } from '../composites/ToneTag';
import {
  EARLY_BIRD_ENDS,
  EARLY_SALES,
  WORKSHOPS,
  WORKSHOP_PRICE,
  WORKSHOP_SEATS,
  daysUntil,
  money,
} from '../content';

const HELP: Array<[icon: string, title: string, text: string, cta: string]> = [
  [
    'graduation-cap',
    'Student or organiser?',
    'A $120 ticket for students and people who run community groups.',
    'Apply',
  ],
  [
    'hand-holding-heart',
    'Need help to come?',
    'Sixty free places with travel and a hotel, picked by a panel.',
    'Apply by 31 March',
  ],
  [
    'file-invoice',
    'Buying for a company?',
    'Invoices with your PO number, and visa letters for anyone who needs one.',
    'Talk to us',
  ],
];

export function Tickets() {
  const days = daysUntil(EARLY_BIRD_ENDS);
  const sold = EARLY_SALES[EARLY_SALES.length - 1].sold;
  return (
    <>
      <PageHead
        crumbs={[['Tickets']]}
        eyebrow={
          <ToneTag tone="warning" icon="clock" isRounded>
            {days > 0
              ? `Early bird ends 31 January · ${days} days left`
              : 'Early bird has ended'}
          </ToneTag>
        }
        title="Tickets"
        text="One ticket covers both days: every talk, lunch and coffee, the harbour social and the recordings."
      />
      <Band>
        <TicketTiers />

        <Columns isVCentered isDesktop gap="6" mt="6">
          <Column size="5">
            <Title as="h2" textSize="4" textWeight="bold">
              Early bird is going
            </Title>
            <Paragraph>
              300 early bird tickets went on sale on 1 December. They sell
              fastest in the first fortnight and again in the last week, so the
              48 left won’t see February.
            </Paragraph>
          </Column>
          <Column>
            <ChartPanel
              icon="chart-line"
              title="Early bird tickets sold"
              note="Running total by week, of 300"
              figure={sold}
              figureLabel="sold so far"
              level="h3"
            >
              <LineChart
                label="Early bird tickets sold, running total by week"
                data={EARLY_SALES}
                dataKey="week"
                series={[{ name: 'sold', label: 'Sold', color: 'primary' }]}
                referenceLines={[
                  {
                    y: 300,
                    label: 'All 300',
                    color: 'warning',
                    labelPosition: 'insideBottomRight',
                    ifOverflow: 'extendDomain',
                  },
                ]}
                height={220}
              />
            </ChartPanel>
          </Column>
        </Columns>

        <Title as="h2" textSize="4" textWeight="bold" mt="6" mb="2">
          Workshops, the day before
        </Title>
        <Paragraph mb="5">
          Wednesday 16 June, three hours each, {WORKSHOP_SEATS} seats a room.
          Add one to any ticket, or buy it on its own.
        </Paragraph>
        <Grid isFixed fixedCols={1} fixedColsTablet={2} gap={5}>
          {WORKSHOPS.map(workshop => {
            const full = workshop.left === 0;
            return (
              <Cell key={workshop.id}>
                <Card fullHeight>
                  <Card.Content>
                    <Flex
                      justifyContent="space-between"
                      alignItems="center"
                      gap="2"
                    >
                      <TrackTag track={workshop.track} />
                      <Strong textSize="5">{money(WORKSHOP_PRICE)}</Strong>
                    </Flex>
                    <Title
                      as="h3"
                      textSize="5"
                      textWeight="semibold"
                      mt="3"
                      mb="1"
                    >
                      <Link
                        as={RouterLink}
                        to={`/schedule/${workshop.id}`}
                        textColor="inherit"
                      >
                        {workshop.title}
                      </Link>
                    </Title>
                    <Flex
                      flexWrap="wrap"
                      alignItems="center"
                      columnGap="3"
                      textSize="7"
                    >
                      <Span display="inline-flex" alignItems="center" gap="2">
                        <Avatar name={workshop.who} size={24} />
                        <span>{workshop.who}</span>
                      </Span>
                      <Span textColor="grey">
                        {workshop.time} · {workshop.level}
                      </Span>
                    </Flex>
                    <Flex alignItems="center" gap="4" mt="4">
                      <Span flexGrow="1">
                        <Progress
                          value={WORKSHOP_SEATS - workshop.left}
                          max={WORKSHOP_SEATS}
                          size="small"
                          color={
                            full
                              ? 'danger'
                              : workshop.left < 5
                                ? 'warning'
                                : 'primary'
                          }
                          mb="1"
                          aria-label={`${WORKSHOP_SEATS - workshop.left} of ${WORKSHOP_SEATS} seats taken`}
                        />
                        <Span
                          textSize="7"
                          textWeight="medium"
                          textColor={full ? 'danger' : 'grey'}
                          colorShade={full ? 'on-scheme' : undefined}
                        >
                          {full
                            ? 'Sold out'
                            : `${workshop.left} of ${WORKSHOP_SEATS} seats left`}
                        </Span>
                      </Span>
                      {full ? (
                        <Button size="small" disabled>
                          Sold out
                        </Button>
                      ) : (
                        <Button
                          as={RouterLink}
                          to={`/tickets/checkout?workshop=${workshop.id}`}
                          size="small"
                          color="primary"
                          aria-label={`Add ${workshop.title}`}
                        >
                          <Icon name="plus" />
                          <span>Add</span>
                        </Button>
                      )}
                    </Flex>
                  </Card.Content>
                </Card>
              </Cell>
            );
          })}
        </Grid>

        <Grid
          isFixed
          fixedCols={1}
          fixedColsTablet={3}
          gap={5}
          mt="6"
          id="help"
        >
          {HELP.map(([icon, title, text, cta]) => (
            <Cell key={title}>
              <Box bgColor="scheme-main-bis" shadow="shadowless" fullHeight>
                <Icon
                  name={icon}
                  size="medium"
                  radius="normal"
                  bgColor="primary"
                  backgroundColorShade="soft"
                  textColor="primary"
                  colorShade="on-scheme"
                />
                <Title as="h3" textSize="6" textWeight="semibold" mt="3" mb="1">
                  {title}
                </Title>
                <Paragraph>{text}</Paragraph>
                <Link
                  href="mailto:tickets@glasspier.example"
                  textWeight="medium"
                >
                  <Span
                    display="inline-flex"
                    alignItems="center"
                    gap="1"
                    mt="3"
                  >
                    <span>{cta}</span>
                    <Icon name="arrow-right" size="small" />
                  </Span>
                </Link>
              </Box>
            </Cell>
          ))}
        </Grid>
      </Band>
    </>
  );
}
