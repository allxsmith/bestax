import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Paragraph,
  SegmentedControl,
  StatusRegion,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { DeskPanel } from '../composites/DeskPanel';
import { FloorCard } from '../composites/FloorCard';
import { FloorList } from '../composites/FloorList';
import { sayIt, useSay } from '../composites/hooks';
import { Card, Heading, PageTitle } from '../composites/Parts';
import { RoomPanel, type Time } from '../composites/RoomPanel';
import {
  NOW_WORDS,
  TODAY,
  dayWords,
  hourWords,
  weekdayOf,
} from '../data/clock';
import { DESK_DAYS, deskDayWords } from '../data/desk-days';
import {
  deskOf,
  floorOf,
  roomOf,
  type FloorId,
  type Room,
} from '../data/floors';
import { personOf } from '../data/people';
import { useStore, type State } from '../data/store';
import { bookingWords, seatsOn, spotOf } from '../data/where';
import { OPENS, SHUTS } from '../data/bookings';

/** What to open on: the first desk that's free, or the first meeting room. */
const firstPick = (
  what: 'desk' | 'room',
  floor: FloorId,
  day: string,
  state: State
) =>
  what === 'room'
    ? floorOf(floor)!.rooms.find(({ seats }) => seats)!.id
    : seatsOn(floorOf(floor)!, state, day).find(({ is }) => is === 'free')?.desk
        .id;

export function Spaces() {
  const state = useStore();
  const [params, setParams] = useSearchParams();
  const [said, say] = useSay();
  const [time, setTime] = useState<Time | null>(null);
  const asked = params.get('pick') ?? undefined;
  const person = personOf(asked);
  const spot = person && spotOf(person, state);
  const pickedDesk = deskOf(asked) ?? deskOf(spot?.id);
  const what =
    pickedDesk || person
      ? 'desk'
      : roomOf(asked)
        ? 'room'
        : params.get('what') === 'desk'
          ? 'desk'
          : 'room';
  const day =
    what === 'desk' && DESK_DAYS.includes(params.get('day') ?? '')
      ? params.get('day')!
      : TODAY;
  const floor =
    floorOf(asked?.split('/')[0])?.id ??
    spot?.floor.id ??
    floorOf(params.get('floor'))?.id ??
    'studio';
  const pick =
    roomOf(asked) || pickedDesk || spot
      ? asked
      : firstPick(what, floor, day, state);

  const go = (next: Record<string, string | undefined>) => {
    const to = new URLSearchParams(params);
    for (const [name, value] of Object.entries(next))
      if (value) to.set(name, value);
      else to.delete(name);
    setParams(to, { replace: true, preventScrollReset: true });
  };

  // The floor and the list each take the other's place, and its buttons.
  const isList = params.get('as') === 'list';
  const wasListRef = useRef(isList);
  useEffect(() => {
    if (wasListRef.current !== isList)
      focusIfLost(document.getElementById('main'));
    wasListRef.current = isList;
  }, [isList]);

  if (isList)
    return (
      <FloorList
        floor={floor}
        onFloor={id => go({ floor: id, pick: undefined })}
        onShow={() => go({ as: undefined })}
      />
    );

  const room = roomOf(pick);
  return (
    <>
      <PageTitle
        title="Rooms and desks"
        aside={
          <SegmentedControl
            aria-label="What to book"
            color="primary"
            hasAddons
            value={what}
            onChange={next => go({ what: next, pick: undefined, floor })}
          >
            <SegmentedControl.Segment value="room">
              A room
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="desk">
              A desk
            </SegmentedControl.Segment>
          </SegmentedControl>
        }
      >
        Pick one on the floor, or from the list.
      </PageTitle>
      <StatusRegion items={said} describe={sayIt} />
      <div className="with-side">
        <FloorCard
          floor={floor}
          onFloor={id => go({ floor: id, pick: undefined, what })}
          day={day}
          pick={pick}
          onPick={id => go({ pick: id })}
        >
          <Paragraph className="is-quiet is-small floor-time">
            {day === TODAY ? (
              <>
                Today at <b>{NOW_WORDS}</b>
              </>
            ) : (
              <b>{deskDayWords(day)}</b>
            )}
          </Paragraph>
        </FloorCard>
        {what === 'room' && room ? (
          <RoomPanel key={room.id} room={room} say={say} onTime={setTime} />
        ) : (
          <DeskPanel
            floor={floor}
            pick={pick}
            day={day}
            onDay={next => go({ day: next === TODAY ? undefined : next })}
            onBook={id => go({ pick: id })}
            say={say}
          />
        )}
      </div>
      <RoomDay
        rooms={floorOf(floor)!.rooms.filter(({ seats }) => seats)}
        pick={pick}
        time={time}
        day={day}
      />
    </>
  );
}

const along = (time: number) =>
  `${((Math.min(Math.max(time, OPENS), SHUTS) - OPENS) / (SHUTS - OPENS)) * 100}%`;

/** The meeting rooms' day, one line each. */
function RoomDay({
  rooms,
  pick,
  time,
  day,
}: {
  rooms: Room[];
  pick?: string;
  /** The time being picked, drawn before it's booked. */
  time: Time | null;
  /** The day the floor above shows. Rooms are only booked for today. */
  day: string;
}) {
  const { bookings } = useStore();
  return (
    <Card className="room-day">
      <Heading>
        {day === TODAY
          ? 'Today’s rooms'
          : `The rooms today, ${weekdayOf(TODAY)}, ${dayWords(TODAY)}`}
      </Heading>
      <div className="room-hours" aria-hidden="true">
        {[9, 11, 13, 15, 17].map(hour => (
          <span key={hour}>{hourWords(hour)}</span>
        ))}
      </div>
      {rooms.map(room => {
        const booked = bookings
          .filter(booking => booking.room === room.id)
          .sort((a, b) => a.from - b.from);
        return (
          <div
            key={room.id}
            className={`room-row${room.id === pick ? ' is-picked' : ''}`}
          >
            <p>
              <b>{room.name}</b>{' '}
              <span className="is-quiet is-small">{room.seats} seats</span>
            </p>
            <ul aria-label={`${room.name} today`}>
              {booked.length === 0 && (
                <li className="is-sr-only">Free all day</li>
              )}
              {booked.map(({ id, from, to, title, isMine }) => (
                <li
                  key={id}
                  className={isMine ? 'is-mine' : undefined}
                  style={{
                    insetInlineStart: along(from),
                    width: `calc(${along(to)} - ${along(from)})`,
                  }}
                >
                  <span aria-hidden="true">{isMine ? 'You' : title}</span>
                  <span className="is-sr-only">
                    {isMine ? `You, ${title}` : title},{' '}
                    {bookingWords({ from, to })}
                  </span>
                </li>
              ))}
              {room.id === pick && time && (
                <li
                  aria-hidden="true"
                  className="is-wanted"
                  style={{
                    insetInlineStart: along(time.from),
                    width: `calc(${along(time.to)} - ${along(time.from)})`,
                  }}
                >
                  <span>You</span>
                </li>
              )}
            </ul>
          </div>
        );
      })}
    </Card>
  );
}
