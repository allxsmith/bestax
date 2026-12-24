import { useId, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Select,
  Span,
  Strong,
  Switch,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { useSession } from '../blocks/auth-kit';
import { saveToCalendar } from '../composites/calendar';
import { Band, Heading, Line, PageHead, bookPath } from '../composites/Parts';
import { focusSoon } from '../composites/focusSoon';
import { useDraft } from '../composites/useDraft';
import { useSaid } from '../composites/useSaid';
import { Times } from '../composites/Times';
import { VisitDialog } from '../composites/VisitDialog';
import {
  DAYS,
  TODAY,
  dayNumber,
  longDay,
  monthDay,
  relativeDay,
  shortDay,
  time,
} from '../data/dates';
import { SALON, personOf, serviceOf } from '../data/salon';
import {
  byEmail,
  canChange,
  cancelOwnVisit,
  historyOf,
  moveOwnVisit,
  setNote,
  setReminder,
  slotsOn,
  useSalon,
} from '../data/store';
import { type Client, type Visit } from '../data/visits';

/** A client's own page: what's booked, what has been, and what we know. */
export function MyVisits() {
  const salon = useSalon();
  const session = useSession();
  const { said, say } = useSaid();
  const client = session ? byEmail(salon, session.user.email) : undefined;
  const first = (session?.user.name ?? '').split(' ')[0];
  const coming = client
    ? salon.visits
        .filter(
          visit =>
            visit.client === client.id &&
            visit.day >= TODAY &&
            visit.status !== 'done'
        )
        .sort((a, b) => a.day.localeCompare(b.day) || a.at - b.at)
    : [];
  const past = client ? historyOf(salon, client.id) : [];
  const next = coming[0];
  const card = client && salon.cards.find(each => each.client === client.id);
  return (
    <Band muted>
      <PageHead
        title={`Hello, ${first}`}
        lead={
          next
            ? `Your next visit is ${relativeDay(next.day)}, at ${time(next.at)}.`
            : 'You have nothing booked.'
        }
      />
      <Columns isDesktop gap="5">
        <Column>
          <Title as="h2" textSize="4" mb="3" id="coming-up" tabIndex={-1}>
            Coming up
          </Title>
          {said}
          {coming.map((visit, k) => (
            <VisitCard
              key={visit.id}
              visit={visit}
              start={k === 0}
              onMoved={(words, done) => say(words, { failed: !done })}
              onCanceled={(words, gone) => {
                say(words, { failed: !gone });
                // Once the dialog has handed the focus back, to a button now gone.
                focusSoon('coming-up');
              }}
            />
          ))}
          {!coming.length && (
            <Box>
              <EmptyState
                icon="calendar-plus"
                titleAs="h3"
                title="Nothing booked"
                description="Pick a service and see every open time."
              >
                <Button as={RouterLink} to="/book" color="primary">
                  Book a visit
                </Button>
              </EmptyState>
            </Box>
          )}
          {past.length > 0 && (
            <Box>
              <Heading small>Past visits</Heading>
              <ul className="salon-rows">
                {past.map((each, k) => {
                  const service = serviceOf(each.service)!;
                  const person = personOf(each.who);
                  return (
                    <li key={`${each.day}-${k}`}>
                      <Flex alignItems="center" flexWrap="wrap" gap="3" py="3">
                        <Block flexGrow="1" mb="0">
                          <Strong display="block">{service.name}</Strong>
                          <Span textSize="7">
                            {monthDay(each.day)}, {person.name}, $
                            {service.price}
                          </Span>
                        </Block>
                        <Button
                          as={RouterLink}
                          to={bookPath(service, { with: person.id })}
                          size="small"
                          aria-label={`Book again: ${service.name} with ${person.first}`}
                        >
                          Book again
                        </Button>
                      </Flex>
                    </li>
                  );
                })}
              </ul>
            </Box>
          )}
        </Column>
        <Column sizeDesktop="4">
          {client && <Note client={client} />}
          <Box>
            <Heading small>Gift card</Heading>
            {card ? (
              <>
                <Title as="p" textSize="3" mb="1">
                  ${card.left.toFixed(2)}
                </Title>
                <Paragraph textSize="7" textColor="grey">
                  Left on the card from {card.from}. It comes off at the desk.
                </Paragraph>
              </>
            ) : (
              <Paragraph>
                None on your account.{' '}
                <RouterLink to="/gift-cards">Check a card's balance</RouterLink>
                .
              </Paragraph>
            )}
          </Box>
          {client && (
            <Box>
              <Heading small>Reminders</Heading>
              <Switch
                checked={!salon.quiet.includes(client.id)}
                onChange={event => setReminder(client.id, event.target.checked)}
                color="primary"
              >
                Email me two hours before
              </Switch>
              <Paragraph
                textSize="7"
                textColor="grey"
                mt="2"
                style={{ overflowWrap: 'anywhere' }}
              >
                To {client.email}.
              </Paragraph>
            </Box>
          )}
          <Box>
            <Heading small>Your account</Heading>
            <RouterLink to="/account/security">
              Password, passkeys and security
            </RouterLink>
          </Box>
        </Column>
      </Columns>
    </Band>
  );
}

/** A visit to come, with its move and cancel. */
function VisitCard({
  visit,
  start,
  onMoved,
  onCanceled,
}: {
  visit: Visit;
  /** Opens with its other times showing, as the next visit does. */
  start: boolean;
  onMoved: (words: string, done: boolean) => void;
  /** `gone` is false for a visit it got too late to cancel, and so stays. */
  onCanceled: (words: string, gone: boolean) => void;
}) {
  const salon = useSalon();
  const person = personOf(visit.who);
  const service = serviceOf(visit.service)!;
  // The day looked at, or null for the one the visit is on, wherever that is.
  const [looked, setDay] = useState<string | null>(null);
  const day = looked ?? visit.day;
  const [at, setAt] = useState<number | null>(null);
  const [moving, setMoving] = useState(start);
  // Whether a press opened it, so the focus comes here and not on load.
  const [pressed, setPressed] = useState(false);
  const [asking, setAsking] = useState(false);
  const free = canChange(visit);
  const list = slotsOn(salon, visit.who, day, visit.slots, visit.id);
  const here = day === visit.day;
  const ready =
    at !== null &&
    !(here && at === visit.at) &&
    list.some(slot => slot.at === at && slot.open);
  const days = DAYS.filter(each =>
    slotsOn(salon, visit.who, each, visit.slots, visit.id).some(
      slot => slot.open
    )
  );
  const moveRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setMoving(false);
    setAt(null);
    setDay(null);
    // A visit moved to within two hours has no buttons left to go back to.
    requestAnimationFrame(() =>
      (moveRef.current ?? document.getElementById('coming-up'))?.focus()
    );
  };
  return (
    <Box>
      <Flex gap="4" alignItems="flex-start" flexWrap="wrap">
        <Block
          bgColor="primary"
          backgroundColorShade="soft"
          radius="normal"
          textAlign="centered"
          px="4"
          py="2"
          mb="0"
        >
          <Span display="block" textSize="7">
            {shortDay(visit.day).replace(/ \d+$/, '')}
          </Span>
          <Title as="p" textSize="3" mb="0">
            {dayNumber(visit.day)}
          </Title>
        </Block>
        <Block flexGrow="1" mb="0" style={{ flexBasis: '14rem' }}>
          <Title as="h3" textSize="4" mb="2">
            {service.name}, {time(visit.at)}
          </Title>
          <Paragraph mb="2">
            With {person.name}, until {time(visit.at + visit.slots)}. $
            {service.price}, paid at the salon.
          </Paragraph>
          <PaleTag color="success">
            <Icon name="circle-check" size="small" />
            <span>Booked</span>
          </PaleTag>
        </Block>
        <Button size="small" onClick={() => saveToCalendar(visit)}>
          <Icon name="calendar-plus" />
          <span>Add to calendar</span>
        </Button>
      </Flex>
      {free && !moving && (
        <Buttons mt="4" mb="0">
          <Button
            ref={moveRef}
            onClick={() => {
              setPressed(true);
              setMoving(true);
            }}
          >
            Move this visit
          </Button>
          <Button onClick={() => setAsking(true)}>Cancel this visit</Button>
        </Buttons>
      )}
      {free && moving && (
        <Block mt="5" mb="0">
          <Title as="h4" textSize="5" mb="3">
            Move it to another time with {person.first}
          </Title>
          <Select
            label="Day"
            // The button that opened this has gone, so the focus comes here.
            autoFocus={pressed}
            value={day}
            onChange={event => {
              setDay(event.target.value);
              setAt(null);
            }}
          >
            {(days.includes(day) ? days : [day, ...days]).map(each => (
              <option key={each} value={each}>
                {shortDay(each)}
              </option>
            ))}
          </Select>
          <Times
            label={`${person.name}, ${longDay(day)}`}
            day={day}
            list={list}
            slots={visit.slots}
            at={at ?? (here ? visit.at : null)}
            onPick={setAt}
            before={here ? `You have ${time(visit.at)} now.` : undefined}
          />
          <Buttons mt="4" mb="0">
            <Button
              color="primary"
              disabled={!ready}
              onClick={() => {
                if (at === null) return;
                const done = moveOwnVisit(visit.id, {
                  who: visit.who,
                  day,
                  at,
                });
                onMoved(
                  done
                    ? `Moved to ${longDay(day)}, ${time(at)}.`
                    : "Your visit wasn't moved: that time has gone, or it's too late to move it here.",
                  done
                );
                if (done) close();
                // The button is off or gone now, whichever it was.
                else focusSoon('coming-up');
              }}
            >
              {ready && at !== null
                ? `Move to ${here ? '' : `${shortDay(day)}, `}${time(at)}`
                : 'Pick a new time'}
            </Button>
            <Button onClick={close}>Keep {time(visit.at)}</Button>
            <Button onClick={() => setAsking(true)}>Cancel this visit</Button>
          </Buttons>
        </Block>
      )}
      <Paragraph textSize="7" textColor="grey" mt="3">
        {free
          ? `Free to move or cancel until ${time(visit.at - 4)} ${relativeDay(visit.day)}.`
          : `It's too close to move or cancel here. Call us on ${SALON.phone}.`}
      </Paragraph>
      {asking && (
        <VisitDialog
          title="Cancel this visit?"
          role="alertdialog"
          action="Cancel the visit"
          danger
          back="Keep it"
          onClose={() => setAsking(false)}
          onSubmit={() => {
            setAsking(false);
            const gone = cancelOwnVisit(visit.id);
            onCanceled(
              gone
                ? `Your ${service.name.toLowerCase()} on ${longDay(visit.day)} is canceled.`
                : `It's too late to cancel this visit here. Call us on ${SALON.phone}.`,
              gone
            );
          }}
        >
          <Paragraph>
            {service.name} with {person.name}, {longDay(visit.day)} at{' '}
            {time(visit.at)}. There's nothing to pay, and the time opens to
            everyone right away.
          </Paragraph>
        </VisitDialog>
      )}
    </Box>
  );
}

/** What the salon keeps about a client, which they can change. */
function Note({ client }: { client: Client }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const draft = useDraft(client.note ?? '');
  const editRef = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    draft.clear();
    requestAnimationFrame(() => editRef.current?.focus());
  };
  return (
    <Box>
      <Heading small>What we know</Heading>
      {!open ? (
        <>
          <Line icon="note-sticky">
            {client.note ? `"${client.note}"` : 'Nothing yet.'}
          </Line>
          <Button
            size="small"
            mt="4"
            ref={editRef}
            onClick={() => setOpen(true)}
          >
            <Icon name="pen" />
            <span>Edit the note</span>
          </Button>
        </>
      ) : (
        <form
          onSubmit={event => {
            event.preventDefault();
            setNote(client.id, draft.value);
            close();
          }}
        >
          <TextArea
            id={`${id}-note`}
            label="Your note"
            rows={3}
            maxLength={300}
            autoFocus
            value={draft.value}
            onChange={event => draft.set(event.target.value)}
            message={
              draft.changed
                ? `The salon changed this while you were writing. It says "${client.note ?? ''}" now, and saving replaces that.`
                : undefined
            }
          />
          <Buttons>
            <Button type="submit" size="small" color="primary">
              Save
            </Button>
            <Button size="small" onClick={close}>
              Keep it as it was
            </Button>
          </Buttons>
        </form>
      )}
    </Box>
  );
}
