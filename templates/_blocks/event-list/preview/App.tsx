import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Section,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { EventList, SignUpDialog, type EventItem } from './blocks/event-list';

const EVENTS: EventItem[] = [
  {
    id: 'show',
    title: 'Winter quilt show',
    date: '2026-12-14',
    end: '2026-12-18',
    time: '10:00 to 4:00',
    place: 'Grange hall',
    text: 'Forty quilts on the walls, and tea at the door.',
    tag: { label: 'Show', color: 'danger' },
    note: { label: 'Helpers needed', color: 'success', icon: 'hand' },
    to: '/shows/winter',
  },
  {
    id: 'bee',
    title: 'Open quilting bee',
    date: '2027-01-09',
    time: '9:00 to noon',
    place: 'Long room',
    text: 'Bring what you’re working on. The big frame is up.',
    tag: { label: 'Bee', color: 'primary', icon: 'scissors' },
    spots: { taken: 18, cap: 30 },
  },
  {
    id: 'dye',
    title: 'Dye pots and wool',
    date: '2027-01-16',
    time: '1:00 to 4:00',
    place: 'Back yard',
    text: 'Onion skins, walnut hulls and madder, and an apron for each of us.',
    tag: { label: 'Class', color: 'warning' },
    spots: { taken: 12, cap: 12 },
  },
];

const SHIFTS = [
  {
    heading: 'Winter quilt show, Thursday',
    icon: 'calendar-day',
    items: [
      {
        id: 'door-1',
        title: 'Door',
        date: '2026-12-17',
        time: '9:30 to 11:30',
        spots: { taken: 1, cap: 2 },
      },
      {
        id: 'door-2',
        title: 'Door',
        date: '2026-12-17',
        time: '2:00 to 4:00',
        spots: { taken: 2, cap: 2 },
      },
    ],
  },
];

// The block on its own, as an invented quilting guild's events.
export default function App() {
  const [event, setEvent] = useState<EventItem>();
  const [name, setName] = useState('');
  const [error, setError] = useState(false);
  const [sent, setSent] = useState(false);
  const pick = (next: EventItem) => {
    setName('');
    setError(false);
    setSent(false);
    setEvent(next);
  };
  const add = (item: EventItem) => (
    <IconButton
      aria-label={`Add ${item.title} to your calendar`}
      icon={<Icon name="calendar-plus" />}
    />
  );
  return (
    <MemoryRouter>
      <Section>
        <Container>
          <Title as="h2" textSize="4">
            Rows
          </Title>
          <Block mb="6">
            <EventList
              label="Coming up"
              level="h3"
              items={EVENTS}
              signUp={{
                label: 'Sign up',
                icon: 'hand',
                onSelect: pick,
                whenFull: { label: 'Join the waitlist' },
              }}
            />
          </Block>
          <Title as="h2" textSize="4">
            Cards
          </Title>
          <Block mb="6">
            <EventList
              label="As cards"
              level="h3"
              layout="cards"
              items={EVENTS}
              actions={add}
            />
          </Block>
          <Columns>
            <Column>
              <EventList
                layout="lines"
                boxed
                tile={false}
                groups={SHIFTS}
                signUp={{ label: 'Sign up', icon: 'hand', onSelect: pick }}
              />
            </Column>
            <Column>
              <EventList
                label="In short"
                layout="lines"
                items={EVENTS.map(({ spots: _, ...item }) => item)}
              />
            </Column>
          </Columns>
        </Container>
      </Section>
      <SignUpDialog
        event={event}
        onClose={() => setEvent(undefined)}
        submit={{ label: 'Sign me up', icon: 'hand' }}
        onSubmit={async () => {
          setError(false);
          // The browser test's stand-in for a request that never arrives.
          if (name === 'Offline') throw new Error('No connection');
          setError(!name.trim());
          setSent(Boolean(name.trim()));
        }}
        error={
          error ? { title: 'Almost there', text: 'Add your name.' } : undefined
        }
        sent={
          sent
            ? {
                title: 'You’re on the list',
                children: (
                  <Paragraph>
                    See you there, <Strong>{name}</Strong>.
                  </Paragraph>
                ),
              }
            : undefined
        }
      >
        <Input
          id="name"
          label="Your name"
          iconLeftName="user"
          value={name}
          onChange={e => setName(e.target.value)}
          color={error ? 'danger' : undefined}
          aria-invalid={error || undefined}
          message={error ? 'Tell us who is coming.' : undefined}
          messageColor="danger"
        />
      </SignUpDialog>
    </MemoryRouter>
  );
}
