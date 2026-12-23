import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Card,
  Cell,
  Column,
  Columns,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Span,
  Steps,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { saveFile } from '../blocks/file-save';
import { Band } from '../blocks/marketing-kit';
import { Brand } from '../composites/Brand';
import { TicketCode } from '../composites/TicketCode';
import { ToneTag } from '../composites/ToneTag';
import { TIERS, WORKSHOPS, money } from '../content';
import { loadOrder, totals, type Order } from '../order';
import { CHECKOUT_STEPS } from './Checkout';

const NEXT: Array<[icon: string, title: string, text: string, to: string]> = [
  [
    'bookmark',
    'Pick your talks',
    'Bookmark sessions and build a schedule that’s yours.',
    '/schedule',
  ],
  [
    'bed',
    'Book a bed',
    'Partner hotels hold our rate until May 15. The codes are on the venue page.',
    '/venue',
  ],
  [
    'id-badge',
    'Collect your badge',
    'From 8:30 AM at the pier gate. Bring the code above, on paper or a phone.',
    '/venue',
  ],
];

/** What an order holds: each tier bought, and each workshop. */
const held = (order: Order) => ({
  tiers: TIERS.filter(tier => (order.tickets[tier.id] ?? 0) > 0),
  workshops: WORKSHOPS.filter(({ id }) => order.workshops.includes(id)),
});

/** Text as a calendar file wants it: RFC 5545 escapes these characters. */
const text = (value: string) =>
  value.replace(/[\\;,]/g, m => `\\${m}`).replace(/\n/g, '\\n');

/** The days and workshops bought, as a calendar file any calendar app opens. */
const calendar = (order: Order) => {
  const { tiers, workshops } = held(order);
  const event = (id: string, lines: string[]) => [
    'BEGIN:VEVENT',
    `UID:${order.id}-${id}@glasspier.example`,
    'DTSTAMP:20270101T000000Z',
    ...lines,
    `LOCATION:${text('Glasspier Hall, Pier 4, Quayside Road, Port Aldine')}`,
    'END:VEVENT',
  ];
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Glasspier//Tickets//EN',
    ...workshops.flatMap(workshop =>
      event(workshop.id, [
        `DTSTART:${workshop.utc[0]}`,
        `DTEND:${workshop.utc[1]}`,
        `SUMMARY:${text(workshop.title)}`,
        `DESCRIPTION:A Glasspier workshop. Order ${order.id}.`,
      ])
    ),
    ...(tiers.length
      ? event('days', [
          'DTSTART;VALUE=DATE:20270617',
          'DTEND;VALUE=DATE:20270619',
          'SUMMARY:Glasspier 2027',
          `DESCRIPTION:Order ${order.id}. Doors open at 8:30 AM both days.`,
        ])
      : []),
    'END:VCALENDAR',
  ].join('\r\n');
};

const receipt = (order: Order) => {
  const { lines, discount, total } = totals(order);
  return [
    `Glasspier 2027, receipt for order ${order.id}`,
    `${order.name}, ${order.email}`,
    '',
    ...lines.map(line => `${line.label}: ${money(line.amount)}`),
    ...(discount ? [`${order.code}: -${money(discount)}`] : []),
    `Total: ${money(total)}`,
    ...(order.card ? [`Paid with the test card ending ${order.card}`] : []),
    '',
    'A demo receipt: no money changed hands.',
  ].join('\n');
};

const Fact = ({ label, value }: { label: string; value: string }) => (
  <Cell>
    <Span display="block" textSize="7" textColor="grey">
      {label}
    </Span>
    <Strong textWeight="medium">{value}</Strong>
  </Cell>
);

export function Confirmed() {
  const order = loadOrder();
  const { tiers, workshops } = held(order);
  const { seats } = totals(order);
  const others = seats - 1;
  return (
    <Band>
      <Columns isCentered>
        <Column sizeDesktop="9">
          <Steps value={4} items={CHECKOUT_STEPS} size="small" />
          <Block textAlign="centered" mt="6">
            <Icon
              name="check"
              size="large"
              textSize="3"
              radius="rounded"
              bgColor="success"
              backgroundColorShade="soft"
              textColor="success"
              colorShade="bold"
            />
            <Title
              as="h1"
              textSize="2"
              textSizeMobile="3"
              textWeight="bold"
              mt="4"
            >
              You’re coming to Glasspier
            </Title>
            <Paragraph textSize="5">
              We’ve sent your ticket and receipt to{' '}
              <Strong>{order.email}</Strong>.
              {order.guest &&
                (others > 1
                  ? ` ${order.guest} gets a link where the other ${others} can add their details.`
                  : ` ${order.guest} gets a link to fill in their own details.`)}
            </Paragraph>
          </Block>

          <Box p="0" overflow="hidden" mt="6">
            <Columns gap="0" mb="0">
              <Column>
                <Block p="5" mb="0">
                  <Flex
                    justifyContent="space-between"
                    alignItems="center"
                    gap="3"
                  >
                    <Brand />
                    <Flex flexWrap="wrap" gap="1">
                      {tiers.map(tier => (
                        <ToneTag
                          key={tier.id}
                          tone="primary"
                          icon="ticket"
                          isRounded
                        >
                          {tier.name}
                        </ToneTag>
                      ))}
                      {tiers.length === 0 && (
                        <ToneTag tone="primary" icon="ticket" isRounded>
                          Workshop only
                        </ToneTag>
                      )}
                    </Flex>
                  </Flex>
                  <Paragraph
                    textSize="7"
                    textWeight="semibold"
                    textColor="grey"
                    textTransform="uppercase"
                    mt="5"
                  >
                    Attendee
                  </Paragraph>
                  <Paragraph textSize="4" textWeight="bold">
                    {order.name}
                  </Paragraph>
                  <Grid
                    isFixed
                    fixedCols={2}
                    fixedColsTablet={3}
                    gap={4}
                    mt="4"
                  >
                    {tiers.length > 0 && (
                      <>
                        <Fact label="When" value="June 17–18, 2027" />
                        <Fact label="Doors" value="8:30 AM both days" />
                      </>
                    )}
                    <Fact label="Where" value="Glasspier Hall, Pier 4" />
                    {workshops.map(workshop => (
                      <Fact
                        key={workshop.id}
                        label={`Workshop, June 16 at ${workshop.starts.replace('Wed ', '')}`}
                        value={workshop.title}
                      />
                    ))}
                    {seats > 1 && (
                      <Fact label="Ticket" value={`1 of ${seats}`} />
                    )}
                    <Fact label="Order" value={order.id} />
                  </Grid>
                </Block>
              </Column>
              <Column isNarrow className="glasspier-stub">
                <Flex
                  flexDirection="column"
                  alignItems="center"
                  justifyContent="center"
                  gap="2"
                  p="5"
                  fullHeight
                >
                  <TicketCode value={`${order.id}-01`} />
                  <Span fontFamily="code" textSize="7">
                    {order.id}-01
                  </Span>
                  <Span textSize="7" textColor="grey">
                    Show this at the door
                  </Span>
                </Flex>
              </Column>
            </Columns>
          </Box>
          <Buttons isCentered mt="5">
            <Button
              color="primary"
              onClick={() =>
                saveFile('glasspier-2027.ics', calendar(order), 'text/calendar')
              }
            >
              <Icon name="calendar-plus" />
              <span>Add to calendar</span>
            </Button>
            <Button
              onClick={() =>
                saveFile(
                  `glasspier-receipt-${order.id}.txt`,
                  receipt(order),
                  'text/plain'
                )
              }
            >
              <Icon name="file-arrow-down" />
              <span>Download receipt</span>
            </Button>
            <Button as={RouterLink} to="/tickets/checkout">
              <Icon name="plus" />
              <span>Buy another</span>
            </Button>
          </Buttons>

          <Title as="h2" textSize="5" textWeight="semibold" mt="6">
            What happens next
          </Title>
          <Grid isFixed fixedCols={1} fixedColsTablet={3} gap={4}>
            {NEXT.map(([icon, title, text, to], index) => (
              <Cell key={title}>
                <Card fullHeight>
                  <Card.Content>
                    <Flex alignItems="center" gap="3">
                      <Tag color="primary" isRounded size="medium" aria-hidden>
                        {index + 1}
                      </Tag>
                      <Icon
                        name={icon}
                        textColor="primary"
                        colorShade="on-scheme"
                      />
                    </Flex>
                    <Title
                      as="h3"
                      textSize="6"
                      textWeight="semibold"
                      mt="3"
                      mb="1"
                    >
                      <RouterLink to={to}>{title}</RouterLink>
                    </Title>
                    <Paragraph>{text}</Paragraph>
                  </Card.Content>
                </Card>
              </Cell>
            ))}
          </Grid>
        </Column>
      </Columns>
    </Band>
  );
}
