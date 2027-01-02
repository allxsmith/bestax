import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import {
  Button,
  Input,
  Paragraph,
  SegmentedControl,
  Switch,
  Title,
} from '@allxsmith/bestax-bulma';
import { NOW_WORDS } from '../data/clock';
import { floorOf, roomOf, type FloorId } from '../data/floors';
import { ME, personOf } from '../data/people';
import { showDesk, useStore } from '../data/store';
import { roomNow, seatsOn } from '../data/where';
import { Face } from './Face';
import { FloorPicker } from './FloorCard';
import { Card, PageTitle } from './Parts';

/** Everything the floor shows, in words. */
export function FloorList({
  floor,
  onFloor,
  onShow,
}: {
  floor: FloorId;
  onFloor: (floor: FloorId) => void;
  onShow: () => void;
}) {
  const state = useStore();
  const [query, setQuery] = useState('');
  const has = (...texts: (string | undefined)[]) =>
    texts.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const data = floorOf(floor)!;
  const seats = seatsOn(data, state);
  const free = seats.filter(
    ({ is, desk }) => is === 'free' && has(`Desk ${desk.name}`, desk.near)
  );
  const rooms = data.rooms.filter(
    room => room.kind !== 'desks' && has(room.name, room.about)
  );
  const taken = [
    ...seats
      .filter(({ is }) => is !== 'free')
      .map(({ desk, is, who }) => ({
        id: desk.id,
        person: is === 'hidden' ? undefined : who,
        title:
          is === 'hidden'
            ? `Desk ${desk.name} is taken`
            : who!.id === ME
              ? 'You'
              : who!.name,
        text: is === 'hidden' ? 'Name not shown' : `Desk ${desk.name}`,
        job: who && is !== 'hidden' ? who.job : undefined,
      })),
    ...data.standing.map(({ who }) => {
      const person = personOf(who)!;
      return {
        id: who,
        person,
        title: person.name,
        text: roomOf(person.room)?.name ?? '',
        job: person.job,
      };
    }),
  ].filter(({ title, text, job }) => has(title, text, job));

  return (
    <>
      <PageTitle
        title="Rooms and desks"
        aside={
          <SegmentedControl
            aria-label="Show as"
            color="primary"
            hasAddons
            value="list"
            onChange={as => as === 'floor' && onShow()}
          >
            <SegmentedControl.Segment value="floor">
              Floor
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="list">
              List
            </SegmentedControl.Segment>
          </SegmentedControl>
        }
      >
        Pick one on the floor, or from the list.
      </PageTitle>
      <div className="filters">
        <FloorPicker value={floor} onChange={onFloor} />
        <Input
          type="search"
          aria-label="Find on this floor"
          placeholder="A person, desk or room"
          iconLeftName="magnifying-glass"
          value={query}
          onChange={event => setQuery(event.target.value)}
          controlClassName="filter-search"
        />
        <Paragraph className="is-quiet is-small floor-time">
          As it is at <b>{NOW_WORDS}</b>
        </Paragraph>
      </div>
      <div className="three">
        <ListCard title="Free desks" count={free.length} none="None like that.">
          {free.map(({ desk }) => (
            <li key={desk.id}>
              <span className="swatch is-free" />
              <div>
                <b>Desk {desk.name}</b>
                <p className="is-quiet is-small">{desk.near}</p>
              </div>
              <Button
                as={Link}
                to={`/spaces?pick=${desk.id}`}
                size="small"
                aria-label={`Book desk ${desk.name}`}
              >
                Book
              </Button>
            </li>
          ))}
        </ListCard>
        <ListCard title="Rooms" count={rooms.length} none="None like that.">
          {rooms.map(room => {
            const now = roomNow(room, state.bookings);
            return (
              <li key={room.id}>
                <span
                  className="swatch"
                  style={{ backgroundColor: room.color }}
                />
                <div>
                  <b>
                    {room.name}
                    {room.seats ? `, ${room.seats} seats` : ''}
                  </b>
                  <p className="is-quiet is-small">{now.long || room.about}</p>
                </div>
                {room.seats && (
                  <Button
                    as={Link}
                    to={`/spaces?pick=${room.id}`}
                    size="small"
                    aria-label={`${now.isBusy ? 'Book for later' : 'Book'}: ${room.name}`}
                  >
                    {now.isBusy ? 'Book for later' : 'Book'}
                  </Button>
                )}
              </li>
            );
          })}
        </ListCard>
        <ListCard
          title="Who’s where"
          count={taken.length}
          none="Nobody like that."
          foot={
            <div className="list-foot">
              <span>
                <b id="show-desk">Show my desk</b>
                <span className="is-quiet is-small">
                  Off hides it everywhere, search too
                </span>
              </span>
              <Switch
                checked={state.showsDesk}
                onChange={event => showDesk(event.target.checked)}
                color="primary"
                aria-labelledby="show-desk"
              />
            </div>
          }
        >
          {taken.map(({ id, person, title, text }) => (
            <li
              key={id}
              className={person?.id === ME ? 'is-picked' : undefined}
            >
              {person ? <Face person={person} /> : <span className="swatch" />}
              <div>
                {person ? (
                  <Link to={`/people?person=${person.id}`} className="row-link">
                    {title}
                  </Link>
                ) : (
                  <b>{title}</b>
                )}
                <p className="is-quiet is-small">{text}</p>
              </div>
            </li>
          ))}
        </ListCard>
      </div>
    </>
  );
}

function ListCard({
  title,
  count,
  none,
  children,
  foot,
}: {
  title: string;
  count: number;
  /** What it says when nothing matches. */
  none: string;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <Card className="is-flush list-card">
      <Title as="h2" className="hd is-card" mb="0">
        {title} <span className="is-quiet">{count}</span>
      </Title>
      {count === 0 ? (
        <p className="is-quiet list-none">{none}</p>
      ) : (
        <ul className="rows">{children}</ul>
      )}
      {foot}
    </Card>
  );
}
