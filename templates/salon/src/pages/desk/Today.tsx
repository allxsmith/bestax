import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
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
  IconButton,
  Paragraph,
  SegmentedControl,
  Span,
  Strong,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import { PaleTag } from '../../blocks/pale-tones';
import {
  AddDialog,
  BreakDialog,
  CancelDialog,
} from '../../composites/DeskDialogs';
import { DayColumn, takenId } from '../../composites/DayColumn';
import { ClientFace } from '../../composites/Parts';
import { focusSoon } from '../../composites/focusSoon';
import { LOOK } from '../../composites/looks';
import { useNarrow } from '../../composites/useNarrow';
import { useSaid } from '../../composites/useSaid';
import {
  DAYS,
  NOW,
  TODAY,
  longDay,
  relativeDay,
  shortDay,
  span,
  time,
} from '../../data/dates';
import { PEOPLE, doers, personOf, serviceOf } from '../../data/salon';
import {
  clientOf,
  firstOpen,
  historyOf,
  hoursOn,
  isFree,
  moveVisit,
  setStatus,
  useSalon,
  visitsOf,
  type Opened,
} from '../../data/store';
import type { Status, Visit } from '../../data/visits';

type Asking =
  { what: 'add' | 'break'; where: Opened } | { what: 'cancel'; id: string };

/** What a visit's next state is, and the button that takes it there. */
const NEXT: Partial<
  Record<Status, { to: Status; label: string; icon: string }>
> = {
  expected: { to: 'here', label: 'Check in', icon: 'door-open' },
  here: { to: 'chair', label: 'Start', icon: 'play' },
  chair: { to: 'done', label: 'Done', icon: 'check' },
};

/**
 * The front desk's day. Each of the team has a column: open half hours to
 * pick, with visits over the ones that are taken. A pick is where Add and
 * Block a break go, and while a visit is being moved, where it goes.
 */
export function Today() {
  const salon = useSalon();
  const narrow = useNarrow();
  const [params, setParams] = useSearchParams();
  const wanted = params.get('day');
  const day = wanted && DAYS.includes(wanted) ? wanted : TODAY;
  const hours = hoursOn(salon, day);
  const [picked, setPicked] = useState<{ who: string; at: number } | null>(
    null
  );
  const [chosen, setChosen] = useState<string>();
  const [moving, setMoving] = useState(false);
  const [asking, setAsking] = useState<Asking>();
  const [shown, setShown] = useState(PEOPLE[0].id);
  const { said, say } = useSaid();

  const all = PEOPLE.flatMap(person => visitsOf(salon, person.id, day)).sort(
    (a, b) => a.at - b.at
  );
  const visits = all.filter(visit => visit.client);
  // A visit being moved is held while the desk looks at another day.
  const select = (moving ? salon.visits : all).find(
    visit => visit.id === chosen
  );
  const moved = moving ? select : undefined;
  const service = serviceOf(select?.service);
  const people = moved && service ? doers(service) : PEOPLE;
  const slots = moved?.slots ?? 1;
  // A pick lasts for as long as the time is free.
  const spot =
    picked && isFree(salon, picked.who, day, picked.at, slots, moved?.id)
      ? picked
      : null;
  const name = (visit: Visit) => clientOf(salon, visit.client)?.name ?? '';

  const focusPanel = () => focusSoon('desk-details');
  const show = (visit: Visit) => {
    setChosen(visit.id);
    setShown(visit.who);
    setMoving(false);
  };
  const step = (visit: Visit) => {
    const next = NEXT[visit.status];
    if (!next) return;
    if (setStatus(visit.id, visit.status, next.to))
      say(`${name(visit)}: ${LOOK[next.to].word}.`);
    else
      say(`${name(visit)}'s visit was just changed in another window.`, {
        failed: true,
      });
    show(visit);
    // The button pressed may have moved to another list or gone.
    focusPanel();
  };
  const go = (to: string) => {
    setPicked(null);
    if (!moved) setChosen(undefined);
    setParams(to === TODAY ? {} : { day: to }, { preventScrollReset: true });
  };
  // A day now closed stays in reach for as long as someone is booked on it.
  const open = DAYS.filter(
    each =>
      each === TODAY ||
      hoursOn(salon, each) ||
      salon.visits.some(visit => visit.client && visit.day === each)
  );
  const before = open.filter(each => each < day).pop();
  const after = open.find(each => each > day);
  // Where Add goes with nothing picked: the first time anyone has this day.
  const where: Opened | undefined = spot
    ? { ...spot, day }
    : (() => {
        const first = firstOpen(salon, PEOPLE, 1);
        return first?.day === day
          ? first
          : hours
            ? PEOPLE.flatMap(person =>
                Array.from({ length: hours.to - hours.from }, (_, k) => ({
                  who: person.id,
                  day,
                  at: hours.from + k,
                }))
              )
                .filter(each => isFree(salon, each.who, day, each.at, 1))
                .sort((a, b) => a.at - b.at)[0]
            : undefined;
      })();
  const waiting = visits.filter(visit => visit.status === 'here');
  const chair = visits.filter(visit => visit.status === 'chair');
  // Booked before the hours changed, so no column has a place for them.
  const outside = visits.filter(
    visit =>
      !hours || visit.at >= hours.to || visit.at + visit.slots <= hours.from
  );
  const coming = visits.filter(
    visit => visit.status === 'expected' && !outside.includes(visit)
  );
  const columns = narrow
    ? people.filter(
        person =>
          person.id ===
          (people.some(each => each.id === shown) ? shown : people[0].id)
      )
    : people;

  const stop = () => {
    setMoving(false);
    setPicked(null);
    focusPanel();
  };
  /** Ends a move that didn't happen, back on the day the visit is on. */
  const giveUp = (visit: Visit) => {
    stop();
    if (visit.day === day) return;
    go(visit.day);
    focusSoon('desk-day');
  };
  // Where a visit being moved would go, once that isn't where it is.
  const fresh =
    moved &&
    spot &&
    (spot.who !== moved.who || spot.at !== moved.at || day !== moved.day)
      ? spot
      : null;
  const move = () => {
    if (!moved || !fresh) return;
    if (!moveVisit(moved.id, { ...fresh, day })) {
      say(
        `${name(moved)} stays at ${time(moved.at)}: the time has gone, or the visit has started.`,
        { failed: true }
      );
      giveUp(moved);
      return;
    }
    say(
      `${name(moved)} moved to ${day === moved.day ? '' : `${relativeDay(day)}, `}${time(fresh.at)} with ${personOf(fresh.who).first}.`
    );
    setShown(fresh.who);
    stop();
  };
  // On a phone the buttons over the day are out of sight of its later times.
  const next = moved ? fresh : spot;

  return (
    <>
      <Flex alignItems="center" flexWrap="wrap" gap="3" mb="4">
        <Title
          as="h1"
          id="desk-day"
          tabIndex={-1}
          textSize="3"
          textSizeMobile="4"
          mb="0"
        >
          {longDay(day)}
        </Title>
        <Buttons hasAddons mb="0">
          <IconButton
            icon="chevron-left"
            aria-label={
              before ? `Back to ${longDay(before)}` : 'The day before'
            }
            disabled={!before}
            onClick={() => before && go(before)}
          />
          <IconButton
            icon="chevron-right"
            aria-label={after ? `On to ${longDay(after)}` : 'The day after'}
            disabled={!after}
            onClick={() => after && go(after)}
          />
        </Buttons>
        <Span textSize="7" textColor="grey" flexGrow="1">
          {[
            day === TODAY && time(NOW),
            `${visits.length} ${visits.length === 1 ? 'visit' : 'visits'}`,
            day === TODAY && `${waiting.length} waiting`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Span>
        {!moved && (
          <Buttons mb="0">
            <Button
              disabled={!where}
              onClick={() => where && setAsking({ what: 'break', where })}
            >
              <Icon name="mug-saucer" />
              <span>Block a break</span>
            </Button>
            <Button
              color="primary"
              disabled={!where}
              onClick={() => where && setAsking({ what: 'add', where })}
            >
              <Icon name="plus" />
              <span>{spot ? `Add at ${time(spot.at)}` : 'Add'}</span>
            </Button>
          </Buttons>
        )}
      </Flex>
      {said}
      {moved && service && (
        <Flex
          alignItems="center"
          flexWrap="wrap"
          gap="3"
          bgColor="primary"
          backgroundColorShade="soft"
          radius="normal"
          p="4"
          mb="4"
        >
          <Block
            id="desk-move"
            tabIndex={-1}
            flexGrow="1"
            mb="0"
            style={{ flexBasis: '16rem' }}
          >
            <Strong>Moving {name(moved)}</Strong>, {service.name.toLowerCase()},
            now {moved.day === day ? '' : `${relativeDay(moved.day)}, `}
            {time(moved.at)} with {personOf(moved.who).first}. Pick an open time
            under{' '}
            {people.length > 1
              ? new Intl.ListFormat('en-US', { type: 'disjunction' }).format(
                  people.map(person => person.first)
                )
              : people[0].first}
            , or go to another day.
          </Block>
          <Buttons mb="0" displayTouch="none">
            <Button color="primary" disabled={!fresh} onClick={move}>
              {spot
                ? `Move to ${time(spot.at)} with ${personOf(spot.who).first}`
                : 'Pick a time'}
            </Button>
            <Button onClick={() => giveUp(moved)}>Stop</Button>
          </Buttons>
        </Flex>
      )}
      <Columns isDesktop gap="4">
        <Column>
          {!hours ? (
            <Box>
              <EmptyState
                icon="moon"
                titleAs="h2"
                title={`Closed ${relativeDay(day)}`}
                description="The week's hours are on the Hours page."
              >
                <Button as={RouterLink} to="/desk/hours">
                  See the hours
                </Button>
              </EmptyState>
            </Box>
          ) : (
            <>
              {narrow && (
                <SegmentedControl
                  aria-label="Whose day"
                  color="primary"
                  hasAddons={false}
                  value={columns[0].id}
                  onChange={setShown}
                  mb="4"
                >
                  {people.map(person => (
                    <SegmentedControl.Segment key={person.id} value={person.id}>
                      {person.first}
                    </SegmentedControl.Segment>
                  ))}
                </SegmentedControl>
              )}
              <div
                className="desk-day"
                style={{ '--desk-people': columns.length } as CSSProperties}
              >
                {columns.map(person => (
                  <DayColumn
                    key={person.id}
                    person={person}
                    day={day}
                    hours={hours}
                    at={spot?.who === person.id ? spot.at : null}
                    onPick={at => setPicked({ who: person.id, at })}
                    selected={chosen}
                    onSelect={visit => {
                      show(visit);
                      focusPanel();
                    }}
                    moving={moved}
                  />
                ))}
              </div>
            </>
          )}
        </Column>
        <Column sizeDesktop="one-quarter">
          {select && (
            <Box p="4">
              <Details
                visit={select}
                onStep={() => step(select)}
                onMove={() => {
                  setMoving(true);
                  setPicked({ who: select.who, at: select.at });
                  // On a phone the panel is far below what to do next.
                  focusSoon('desk-move');
                }}
                onCancel={() => setAsking({ what: 'cancel', id: select.id })}
                moving={Boolean(moved)}
              />
            </Box>
          )}
          {outside.length > 0 && (
            <List title="Outside the hours" count={outside.length} empty="">
              {outside.map(visit => (
                <Row
                  key={visit.id}
                  visit={visit}
                  disabled={Boolean(moved)}
                  onOpen={() => {
                    show(visit);
                    focusPanel();
                  }}
                />
              ))}
            </List>
          )}
          {hours && (
            <>
              <List
                title="Waiting"
                count={waiting.length}
                color="warning"
                empty="Nobody is waiting."
              >
                {waiting.map(visit => (
                  <Row
                    key={visit.id}
                    visit={visit}
                    disabled={Boolean(moved)}
                    onOpen={() => {
                      show(visit);
                      focusPanel();
                    }}
                  >
                    <Button
                      size="small"
                      disabled={Boolean(moved)}
                      onClick={() => step(visit)}
                      aria-label={`Start: ${name(visit)}`}
                    >
                      Start
                    </Button>
                  </Row>
                ))}
              </List>
              <List
                title="With us"
                count={chair.length}
                color="primary"
                empty="Every chair is free."
              >
                {chair.map(visit => (
                  <Row
                    key={visit.id}
                    visit={visit}
                    disabled={Boolean(moved)}
                    onOpen={() => {
                      show(visit);
                      focusPanel();
                    }}
                  >
                    <Button
                      size="small"
                      disabled={Boolean(moved)}
                      onClick={() => step(visit)}
                      aria-label={`Done: ${name(visit)}`}
                    >
                      Done
                    </Button>
                  </Row>
                ))}
              </List>
              <List
                title="Coming next"
                count={coming.length}
                empty="Nobody else is booked."
              >
                {coming.slice(0, 3).map(visit => (
                  <Row
                    key={visit.id}
                    visit={visit}
                    disabled={Boolean(moved)}
                    onOpen={() => {
                      show(visit);
                      focusPanel();
                    }}
                  />
                ))}
              </List>
            </>
          )}
        </Column>
      </Columns>
      {narrow && (moved || spot) && (
        <Flex
          className="salon-bar desk-bar"
          alignItems="center"
          gap="2"
          px="5"
          py="3"
        >
          <Block flexGrow="1" mb="0">
            <Strong display="block">
              {next
                ? `${time(next.at)} with ${personOf(next.who).first}`
                : 'Pick a time'}
            </Strong>
            <Span textSize="7">
              {moved ? `Moving ${name(moved)}` : shortDay(day)}
            </Span>
          </Block>
          {moved ? (
            <>
              <Button onClick={() => giveUp(moved)}>Stop</Button>
              <Button color="primary" disabled={!fresh} onClick={move}>
                Move
              </Button>
            </>
          ) : (
            where && (
              <>
                <IconButton
                  icon="mug-saucer"
                  aria-label="Block a break"
                  onClick={() => setAsking({ what: 'break', where })}
                />
                <Button
                  color="primary"
                  onClick={() => setAsking({ what: 'add', where })}
                >
                  <Icon name="plus" />
                  <span>Add</span>
                </Button>
              </>
            )
          )}
        </Flex>
      )}
      {asking?.what === 'add' && (
        <AddDialog
          where={asking.where}
          onClose={() => setAsking(undefined)}
          onAdded={visit => {
            setAsking(undefined);
            setPicked(null);
            show(visit);
            say(`Booked ${time(visit.at)} with ${personOf(visit.who).first}.`);
            focusPanel();
          }}
        />
      )}
      {asking?.what === 'break' && (
        <BreakDialog
          where={asking.where}
          onClose={() => setAsking(undefined)}
          onBlocked={words => {
            setAsking(undefined);
            setPicked(null);
            setShown(asking.where.who);
            say(words);
            // The button that asked goes with the pick, so on to the break.
            focusSoon(takenId(asking.where));
          }}
        />
      )}
      {asking?.what === 'cancel' && select?.id === asking.id && (
        <CancelDialog
          visit={select}
          onClose={() => setAsking(undefined)}
          onCanceled={(words, gone) => {
            setAsking(undefined);
            setChosen(undefined);
            say(words, { failed: !gone });
            // The panel the dialog was opened from has gone with the visit.
            focusSoon('desk-day');
          }}
        />
      )}
    </>
  );
}

/** The visit picked in the day, with what can be done with it. */
function Details({
  visit,
  moving,
  onStep,
  onMove,
  onCancel,
}: {
  visit: Visit;
  moving: boolean;
  onStep: () => void;
  onMove: () => void;
  onCancel: () => void;
}) {
  const salon = useSalon();
  const client = clientOf(salon, visit.client);
  const service = serviceOf(visit.service);
  const look = LOOK[visit.status];
  const Look = look.color ? PaleTag : Tag;
  const next = NEXT[visit.status];
  const before = client
    ? historyOf(salon, client.id).length - (visit.status === 'done' ? 1 : 0)
    : 0;
  // The client's own note always shows: it may hold an allergy.
  const notes = [
    ['About them', client?.note],
    ['For this visit', visit.note],
  ].filter(([, text]) => text);
  const today = visit.day === TODAY;
  return (
    <>
      <Title
        as="h2"
        className="desk-details"
        textSize="5"
        mb="1"
        id="desk-details"
        tabIndex={-1}
      >
        {client?.name ?? visit.what ?? 'Break'}
      </Title>
      {client && (
        <Paragraph textSize="7" mb="3">
          {before ? `${before} before this. ` : 'First visit. '}
          <RouterLink to={`/desk/clients/${client.id}`}>
            Their page
            <Span visibility="sr-only">, {client.name}</Span>
          </RouterLink>
        </Paragraph>
      )}
      <Paragraph textSize="7" mb="3">
        {service && (
          <Strong display="block">
            {service.name}, {`$${service.price}`}
          </Strong>
        )}
        {span(visit.at, visit.slots)} with {personOf(visit.who).first}
      </Paragraph>
      {client && (
        <Look color={look.color} mb="3">
          <Icon name={look.icon} size="small" />
          <span>{look.word}</span>
        </Look>
      )}
      {notes.map(([label, text]) => (
        <Paragraph
          key={label}
          textSize="7"
          className="salon-muted"
          radius="normal"
          p="3"
          mb="3"
        >
          <Strong display="block">{label}</Strong>"{text}"
        </Paragraph>
      ))}
      {!moving && (
        <Buttons mb="0">
          {client && next && today && (
            <Button color="primary" size="small" onClick={onStep}>
              <Icon name={next.icon} />
              <span>{next.label}</span>
            </Button>
          )}
          {visit.status === 'expected' && (
            <Button size="small" onClick={onMove}>
              Move
            </Button>
          )}
          {(visit.status === 'expected' || visit.status === 'break') && (
            <Button size="small" onClick={onCancel}>
              {client ? 'Cancel' : 'Remove'}
            </Button>
          )}
        </Buttons>
      )}
    </>
  );
}

function List({
  title,
  count,
  color,
  empty,
  children,
}: {
  title: string;
  count: number;
  color?: 'warning' | 'primary';
  empty: string;
  children: ReactNode;
}) {
  const Count = color ? PaleTag : Tag;
  return (
    <Box p="4">
      <Title as="h2" textSize="5" mb="2">
        {title}{' '}
        <Count color={color} isRounded>
          {count}
        </Count>
      </Title>
      {count ? (
        <ul>{children}</ul>
      ) : (
        <Paragraph textSize="7">{empty}</Paragraph>
      )}
    </Box>
  );
}

function Row({
  visit,
  disabled,
  onOpen,
  children,
}: {
  visit: Visit;
  /** While a visit is being moved, which another press would swap. */
  disabled: boolean;
  onOpen: () => void;
  children?: ReactNode;
}) {
  const name = clientOf(useSalon(), visit.client)?.name ?? '';
  return (
    <li>
      <Flex alignItems="center" gap="2" py="2">
        <ClientFace name={name} />
        <Block flexGrow="1" mb="0" textSize="7">
          <Strong display="block">{name}</Strong>
          {time(visit.at)}, {personOf(visit.who).first}
        </Block>
        {children ?? (
          <Button
            size="small"
            disabled={disabled}
            onClick={onOpen}
            aria-label={`Open: ${name}`}
          >
            Open
          </Button>
        )}
      </Flex>
    </li>
  );
}
