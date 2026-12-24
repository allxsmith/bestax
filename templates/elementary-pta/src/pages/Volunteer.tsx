import { useEffect, useRef, useState } from 'react';
import {
  Block,
  Box,
  Button,
  Checkbox,
  Column,
  Columns,
  Flex,
  Icon,
  Input,
  Paragraph,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { EventList, SignUpDialog, type EventItem } from '../blocks/event-list';
import { Band } from '../blocks/marketing-kit';
import { saveEvents } from '../composites/calendar';
import { isEmail, problemProps, send, type Problems } from '../composites/form';
import { IconLine } from '../composites/IconLine';
import { OnTheList, onTheListId } from '../composites/OnTheList';
import { Optional } from '../composites/Optional';
import { PageHead } from '../composites/PageHead';
import { SHIFTS } from '../content';

const EMPTY = { name: '', email: '', phone: '', remind: true };

const HOW = [
  {
    icon: 'hand',
    title: 'Pick a shift',
    text: 'Most take less than an hour.',
  },
  {
    icon: 'envelope',
    title: 'Get a reminder',
    text: 'The day before, by email.',
  },
  {
    icon: 'mug-hot',
    title: 'Show up',
    text: 'A board member meets you and shows you the ropes.',
  },
];

const ROLES = [
  {
    icon: 'people-group',
    title: 'Room parent',
    text: 'The go-between for one class and its families.',
  },
  {
    icon: 'book-open-reader',
    title: 'Library helper',
    text: 'Shelve and read aloud, one morning a week.',
  },
  {
    icon: 'seedling',
    title: 'Garden crew',
    text: 'Weed and water the beds on Saturday mornings.',
  },
];

export function Volunteer() {
  const [groups, setGroups] = useState(SHIFTS);
  const [shift, setShift] = useState<EventItem>();
  const [values, setValues] = useState(EMPTY);
  const [problems, setProblems] = useState<Problems>({});
  // What was sent for each shift they're on the list for, by its id. One can
  // answer after the fields have changed, or the dialog has moved on.
  const [sent, setSent] = useState<Partial<Record<string, typeof EMPTY>>>({});
  const thanks = shift && sent[shift.id];
  // The shifts this visitor is on, by id, which stay when `sent` starts over.
  const [mine, setMine] = useState<string[]>([]);
  // A shift signed up for loses its button, and the focus with it when the
  // dialog closes or a late answer lands. Its note takes the focus instead.
  const landedRef = useRef<string>(undefined);
  useEffect(() => {
    const id = landedRef.current;
    if (shift || !id) return;
    landedRef.current = undefined;
    const { activeElement: now, body } = document;
    // The closed dialog's own button can still hold it, out of sight.
    if (!now || now === body || now.getClientRects().length === 0)
      document
        .getElementById(onTheListId(id))
        // They may have scrolled on to another shift by now.
        ?.focus({ preventScroll: true });
  }, [shift, mine]);

  const open = groups
    .flatMap(({ items }) => items)
    .reduce((sum, { spots }) => sum + (spots ? spots.cap - spots.taken : 0), 0);

  const set = (change: Partial<typeof EMPTY>) => {
    setValues(now => ({ ...now, ...change }));
    // A field that's being fixed drops its problem.
    setProblems(now => {
      const left = { ...now };
      for (const name of Object.keys(change)) delete left[name];
      return left;
    });
  };

  const pick = (event: EventItem) => {
    setShift(event);
    setProblems({});
    // Picked again, a shift starts over, for somebody else to join it.
    setSent(now => ({ ...now, [event.id]: undefined }));
    if (mine.includes(event.id)) setValues(EMPTY);
  };

  const submit = async () => {
    const found: Problems = {};
    if (!values.name.trim()) found.name = 'Tell us who is coming.';
    if (!isEmail(values.email))
      found.email = 'We need an email for the reminder.';
    setProblems(found);
    if (!shift || Object.keys(found).length > 0) return;
    await send();
    setGroups(now =>
      now.map(group => ({
        ...group,
        items: group.items.map(item =>
          item.id === shift.id && item.spots
            ? {
                ...item,
                spots: { ...item.spots, taken: item.spots.taken + 1 },
              }
            : item
        ),
      }))
    );
    setSent(now => ({ ...now, [shift.id]: values }));
    setMine(now => [...new Set([...now, shift.id])]);
    landedRef.current = shift.id;
  };

  return (
    <>
      <PageHead
        title="Volunteer"
        text="Pick a shift, leave your name, and we’ll send a reminder the day before. No experience, no account, no long meetings."
      >
        <Box textAlign="centered" mb="0">
          <Title
            as="p"
            textSize="2"
            textColor="primary"
            colorShade="on-scheme"
            mb="0"
          >
            {open}
          </Title>
          <Paragraph textSize="7">open spots</Paragraph>
        </Box>
      </PageHead>
      <Band aria-label="Shifts">
        <Columns isDesktop gap="5">
          <Column>
            <EventList
              groups={groups}
              layout="lines"
              boxed
              tile={false}
              signUp={{
                label: 'Sign up',
                icon: 'hand',
                onSelect: pick,
                for: ({ id }) => !mine.includes(id),
              }}
              actions={event =>
                mine.includes(event.id) && (
                  <OnTheList shift={event} onAdd={pick} />
                )
              }
            />
          </Column>
          <Column sizeDesktop="4">
            <Box>
              <Title as="h2" textSize="5" mb="4">
                How it works
              </Title>
              <Flex flexDirection="column" gap="2">
                {HOW.map(({ text, ...line }) => (
                  <IconLine key={line.title} {...line}>
                    {text}
                  </IconLine>
                ))}
              </Flex>
            </Box>
            <Box>
              <Title as="h2" textSize="5" mb="4">
                All-year roles
              </Title>
              <Flex flexDirection="column" gap="2">
                {ROLES.map(({ text, ...line }) => (
                  <IconLine key={line.title} {...line} tone="success">
                    {text}
                  </IconLine>
                ))}
              </Flex>
            </Box>
          </Column>
        </Columns>
      </Band>
      <SignUpDialog
        event={shift}
        onClose={() => setShift(undefined)}
        submit={{ label: 'Sign me up', icon: 'hand' }}
        onSubmit={submit}
        error={
          Object.keys(problems).length > 0
            ? {
                title: 'Almost there',
                text: 'Add your name and an email we can remind you at.',
              }
            : undefined
        }
        sent={
          thanks
            ? {
                title: 'You’re on the list',
                children: (
                  <>
                    <Paragraph textSize="5">
                      See you there, <Strong>{thanks.name.trim()}</Strong>.
                    </Paragraph>
                    <Paragraph>
                      {thanks.remind
                        ? `A reminder goes to ${thanks.email.trim()} the day before.`
                        : 'We won’t send a reminder, so put it on your calendar.'}
                    </Paragraph>
                  </>
                ),
                actions: (
                  <Button
                    onClick={() => saveEvents(`${shift.id}.ics`, [shift])}
                  >
                    <Icon name="calendar-plus" />
                    <span>Add to calendar</span>
                  </Button>
                ),
              }
            : undefined
        }
      >
        <Columns>
          <Column>
            <Input
              label="Your name"
              iconLeftName="user"
              autoComplete="name"
              required
              value={values.name}
              onChange={event => set({ name: event.target.value })}
              {...problemProps(problems.name)}
            />
          </Column>
          <Column>
            <Input
              label="Email"
              type="email"
              iconLeftName="envelope"
              autoComplete="email"
              required
              value={values.email}
              onChange={event => set({ email: event.target.value })}
              {...problemProps(problems.email)}
            />
          </Column>
        </Columns>
        <Input
          label={<Optional>Phone</Optional>}
          type="tel"
          iconLeftName="phone"
          autoComplete="tel"
          message="Only if you’d like a text the morning of."
          value={values.phone}
          onChange={event => set({ phone: event.target.value })}
        />
        <Block mt="4" mb="0">
          <Checkbox
            checked={values.remind}
            onChange={event => set({ remind: event.target.checked })}
          >
            Remind me the day before
          </Checkbox>
        </Block>
      </SignUpDialog>
    </>
  );
}
