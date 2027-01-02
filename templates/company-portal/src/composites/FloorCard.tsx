import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { TODAY } from '../data/clock';
import { onDay } from '../data/desk-days';
import { FLOORS, deskOf, floorOf, roomOf, type FloorId } from '../data/floors';
import { personOf } from '../data/people';
import { useStore, type State } from '../data/store';
import { deskFor, myDesk, roomNow, seatsOn } from '../data/where';
import { Floor, type Flag } from './Floor';

/** Works, Studio or Office. */
export function FloorPicker({
  value,
  onChange,
}: {
  value: FloorId;
  onChange: (floor: FloorId) => void;
}) {
  return (
    <SegmentedControl
      aria-label="Floor"
      color="primary"
      hasAddons
      value={value}
      onChange={id => {
        const floor = floorOf(id);
        if (floor) onChange(floor.id);
      }}
    >
      {FLOORS.map(({ id, name }) => (
        <SegmentedControl.Segment key={id} value={id}>
          {name}
        </SegmentedControl.Segment>
      ))}
    </SegmentedControl>
  );
}

/** What the flag over a pick says. */
export function flagFor(
  pick: string | undefined,
  state: State,
  day = TODAY
): Flag | undefined {
  const person = personOf(pick);
  if (person) {
    const desk = deskFor(person, state, day);
    if (desk) return { title: person.name, text: `Desk ${desk.name}` };
    const room = person.room && roomOf(person.room);
    return room ? { title: person.name, text: room.name } : undefined;
  }
  const desk = deskOf(pick);
  if (desk) {
    const seat = seatsOn(
      FLOORS.find(({ desks }) => desks.includes(desk))!,
      state,
      day
    ).find(each => each.desk === desk)!;
    if (seat.is === 'taken')
      return { title: seat.who!.name, text: `Desk ${desk.name}` };
    return {
      title: `Desk ${desk.name}`,
      text:
        seat.is === 'free'
          ? `Free ${onDay(day)}`
          : seat.is === 'mine'
            ? `Yours ${onDay(day)}`
            : 'Taken',
    };
  }
  const room = roomOf(pick);
  return room
    ? { title: room.name, text: roomNow(room, state.bookings).words }
    : undefined;
}

/** A floor in its card: which one, the drawing, and what the colors mean. */
export function FloorCard({
  floor,
  onFloor,
  day = TODAY,
  pick,
  onPick,
  children,
  strip,
}: {
  floor: FloorId;
  onFloor: (floor: FloorId) => void;
  day?: string;
  pick?: string;
  onPick: (id: string) => void;
  /** Across from the floors: what time it shows. */
  children?: ReactNode;
  /** About the pick, under the drawing. */
  strip?: ReactNode;
}) {
  const state = useStore();
  const data = floorOf(floor)!;
  const flag = useMemo(() => flagFor(pick, state, day), [pick, state, day]);
  const isMineHere = myDesk(state, day).id.startsWith(floor);
  return (
    <section className="floor-card" aria-label="The floor">
      <div className="floor-card-top">
        <FloorPicker value={floor} onChange={onFloor} />
        {children}
      </div>
      <Floor floor={data} day={day} pick={pick} flag={flag} onPick={onPick} />
      {strip && <div className="floor-strip">{strip}</div>}
      <div className="floor-card-foot">
        <span className="key is-free">Free desk</span>
        <span className="key is-taken">Taken</span>
        {state.showsDesk && isMineHere && (
          <span className="key is-mine">Yours</span>
        )}
        <Link to={`/spaces?as=list&floor=${floor}`} className="more">
          See it as a list
        </Link>
      </div>
    </section>
  );
}
