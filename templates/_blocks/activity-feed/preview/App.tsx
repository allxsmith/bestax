import { useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Section,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { ActivityFeed, type ActivityEvent } from './blocks/activity-feed';

const WINS: ActivityEvent[] = [
  {
    id: 'w1',
    icon: 'trophy',
    color: 'success',
    subject: 'Quillon Bakeries',
    title: 'Quillon Bakeries',
    detail: 'Growth plan · Ana Ferreira',
    value: '$96K',
    time: '4 min ago',
  },
  {
    id: 'w2',
    icon: 'trophy',
    color: 'success',
    subject: 'Marrow Street Clinics',
    title: 'Marrow Street Clinics',
    detail: 'Scale plan · Tomas Lindgren',
    value: '$184K',
    time: '1 h ago',
  },
  {
    id: 'w3',
    icon: 'trophy',
    color: 'success',
    subject: 'Meridian Florists',
    title: 'Meridian Florists',
    detail: 'Invoicing · Ines Okafor',
    value: '$42.5K',
    time: '3 h ago',
  },
];

const EVENTS: ActivityEvent[] = [
  {
    id: 'e1',
    icon: 'arrow-right',
    color: 'link',
    title: 'Moved Harbor Outfitters to Negotiation',
    detail: '$148K · 80% likely',
    time: '2 h ago',
  },
  {
    id: 'e2',
    icon: 'file-signature',
    color: 'info',
    title: 'Sent a proposal to Alder Law',
    detail: '$61K · 3 offices',
    time: 'Yesterday',
  },
  {
    id: 'e3',
    icon: 'calendar-check',
    color: 'primary',
    title: 'Booked a demo with Saltmeadow Grocers',
    detail: 'Thursday, 10:00',
    time: 'Mon',
  },
];

const NEXT = ['Copperline Plumbing', 'Lumen Yoga', 'Pebble Lane Pets'];

// A box with a heading, its content padded, or flush for a list.
function Panel({
  title,
  actions,
  flush = false,
  children,
}: {
  title: string;
  actions?: ReactNode;
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <Box p={flush ? '0' : undefined} pb={flush ? '2' : undefined}>
      <Flex
        justifyContent="space-between"
        alignItems="center"
        mb="4"
        px={flush ? '5' : undefined}
        pt={flush ? '4' : undefined}
      >
        <Title as="h2" textSize="6" mb="0">
          {title}
        </Title>
        {actions}
      </Flex>
      {children}
    </Box>
  );
}

// The block on its own: a live list of wins, which gains one at the press of
// a button, a timeline of what one person did, one loading and one with
// nothing yet.
export default function App() {
  const [wins, setWins] = useState(WINS);
  const add = () => {
    const name = NEXT[(wins.length - WINS.length) % NEXT.length];
    setWins([
      {
        id: `w${wins.length + 1}`,
        icon: 'trophy',
        color: 'success',
        subject: name,
        title: name,
        detail: 'Growth plan · Jo Whitaker',
        value: '$58K',
        time: 'Just now',
      },
      ...wins,
    ]);
  };
  // A refresh loads the wins again, a new one among them: what a load
  // brings is no arrival, so it's not announced.
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => {
      add();
      setRefreshing(false);
    }, 600);
  };
  return (
    <Section>
      <Container>
        <Columns isMultiline>
          <Column sizeDesktop="half">
            <Panel
              title="Recent wins"
              flush
              actions={
                <Flex gap="2">
                  <Button size="small" onClick={refresh}>
                    <Icon name="rotate" />
                    <Span>Refresh</Span>
                  </Button>
                  <Button size="small" onClick={add}>
                    <Icon name="plus" />
                    <Span>Add a win</Span>
                  </Button>
                </Flex>
              }
            >
              <ActivityFeed
                events={wins}
                variant="list"
                live
                loading={refreshing}
              />
            </Panel>
          </Column>
          <Column sizeDesktop="half">
            <Panel title="Activity">
              <ActivityFeed events={EVENTS} />
            </Panel>
            <Panel title="Loading">
              <ActivityFeed events={[]} loading rows={2} />
            </Panel>
            <Panel title="Nothing yet">
              <ActivityFeed
                events={[]}
                empty={
                  <EmptyState
                    size="small"
                    icon={<Icon name="trophy" />}
                    title="No wins yet this quarter"
                    description="The first one lands here the moment it closes."
                  />
                }
              />
            </Panel>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
