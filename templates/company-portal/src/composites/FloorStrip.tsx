import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import { deskOf, floorOf, roomOf, type FloorId } from '../data/floors';
import { ME, firstName, personOf } from '../data/people';
import { useStore } from '../data/store';
import { deskFor, roomNow, seatsOn } from '../data/where';
import { Face } from './Face';

/** What's picked on the floor, in words, and what you can do about it. */
export function FloorStrip({ floor, pick }: { floor: FloorId; pick?: string }) {
  const state = useStore();
  const seats = seatsOn(floorOf(floor)!, state);
  const seat = seats.find(({ desk }) => desk.id === pick);
  const person = personOf(pick) ?? seat?.who;
  if (person) {
    const desk = deskFor(person, state);
    const room = roomOf(person.room);
    const isMe = person.id === ME;
    const at = desk ? `Desk ${desk.name}. ${desk.near}` : room?.name;
    return (
      <>
        <Face person={person} />
        <div aria-live="polite">
          <b>{isMe ? `${person.name} (you)` : person.name}</b>
          <p className="is-quiet is-small">
            {at ?? 'In today. Your desk isn’t shown'}
          </p>
        </div>
        {isMe ? (
          <Button as={Link} to="/spaces?what=desk" size="small">
            Change desk
          </Button>
        ) : (
          <Button as={Link} to={`/people?person=${person.id}`} size="small">
            See {firstName(person)}’s page
          </Button>
        )}
      </>
    );
  }
  const desk = deskOf(pick);
  const room = roomOf(pick);
  if (desk && seat)
    return (
      <>
        <div aria-live="polite">
          <b>Desk {desk.name}</b>
          <p className="is-quiet is-small">
            {seat.is === 'free'
              ? `Free today. ${desk.near}`
              : 'Taken. Name not shown'}
          </p>
        </div>
        {seat.is === 'free' && (
          <Button
            as={Link}
            to={`/spaces?floor=${floor}&pick=${desk.id}`}
            size="small"
          >
            Book desk {desk.name}
          </Button>
        )}
      </>
    );
  if (room)
    return (
      <>
        <div aria-live="polite">
          <b>{room.name}</b>
          <p className="is-quiet is-small">
            {[roomNow(room, state.bookings).long, room.about]
              .filter(Boolean)
              .join('. ')}
          </p>
        </div>
        {room.seats && (
          <Button
            as={Link}
            to={`/spaces?floor=${floor}&pick=${room.id}`}
            size="small"
          >
            Book {room.name}
          </Button>
        )}
      </>
    );
  return (
    <p className="is-quiet" aria-live="polite">
      {floorOf(floor)!.about}. Pick a person, a desk or a room.
    </p>
  );
}
