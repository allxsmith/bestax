import { useRef } from 'react';
import { Link } from 'react-router';
import { Button, Select, Title } from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { DESK_DAYS, deskDayWords, onDay } from '../data/desk-days';
import { deskOf, floorOf, type FloorId } from '../data/floors';
import { ME, firstName, me, personOf } from '../data/people';
import { bookDesk, giveUpDesk, useStore } from '../data/store';
import { myDesk, seatsOn } from '../data/where';
import { Face } from './Face';
import { Card } from './Parts';

/** A desk for a day: book it, or see who has it. */
export function DeskPanel({
  floor,
  pick,
  day,
  onDay: onDayChange,
  onBook,
  say,
}: {
  floor: FloorId;
  pick?: string;
  day: string;
  onDay: (day: string) => void;
  /** Keeps a desk picked once it's booked. */
  onBook: (desk: string) => void;
  say: (text: string) => void;
}) {
  const state = useStore();
  // The button that was pressed goes, so what it did takes the keyboard.
  const noteRef = useRef<HTMLDivElement>(null);
  const toNote = () =>
    requestAnimationFrame(() => focusIfLost(noteRef.current));
  const seats = seatsOn(floorOf(floor)!, state, day);
  const seat = seats.find(
    ({ desk, who }) => desk.id === pick || who?.id === pick
  );
  const person = seat?.who ?? personOf(pick);
  const mine = myDesk(state, day);
  const usual = deskOf(me.desk)!;
  const isMine = seat?.desk === mine;
  const left = seats.filter(({ is }) => is === 'free').length;
  return (
    <Card className="pick-panel" aria-label="The desk you picked">
      <Title as="h2" className="hd is-name" mb="0">
        {seat ? `Desk ${seat.desk.name}` : (person?.name ?? 'No desk free')}
      </Title>
      <p className="is-quiet">
        {seat?.desk.near ??
          (person ? person.job : 'Try another day, or another floor')}
      </p>
      <Select
        label="Which day"
        isFullwidth
        value={day}
        onChange={event => onDayChange(event.target.value)}
      >
        {DESK_DAYS.map(each => (
          <option key={each} value={each}>
            {deskDayWords(each)}
          </option>
        ))}
      </Select>
      <div ref={noteRef} tabIndex={-1} aria-live="polite" className="pile">
        {isMine ? (
          <p className="note is-good">
            <b>It’s yours {onDay(day)}.</b>{' '}
            {seat.desk === usual
              ? 'It’s where you usually sit.'
              : `Desk ${usual.name} is free for someone else.`}
          </p>
        ) : seat?.is === 'free' ? (
          <p className="note is-good">
            Free {onDay(day)}. You’d give up desk {mine.name} for the day.
          </p>
        ) : seat?.is === 'hidden' ? (
          <p className="note is-plain">
            Taken. Whoever it is would rather not say.
          </p>
        ) : person && person.id !== ME ? (
          <div className="who">
            <Face person={person} />
            <div>
              <Link to={`/people?person=${person.id}`}>{person.name}</Link>
              <p className="is-quiet is-small">{person.job}</p>
            </div>
          </div>
        ) : null}
      </div>
      {seat?.is === 'free' && (
        <Button
          color="primary"
          isFullwidth
          onClick={() => {
            if (seat.desk === usual) giveUpDesk(day);
            else bookDesk(day, seat.desk.id);
            onBook(seat.desk.id);
            say(`Desk ${seat.desk.name} is yours ${onDay(day)}`);
            toNote();
          }}
        >
          Book desk {seat.desk.name} {onDay(day)}
        </Button>
      )}
      {isMine && seat.desk !== usual && (
        <Button
          isFullwidth
          onClick={() => {
            giveUpDesk(day);
            onBook(usual.id);
            say(`You’re back at desk ${usual.name} ${onDay(day)}`);
            toNote();
          }}
        >
          Go back to desk {usual.name}
        </Button>
      )}
      {seat?.is !== 'free' && !isMine && (
        <p className="is-quiet is-small">
          {left === 0
            ? 'No desk is free on this floor.'
            : `${left} ${left === 1 ? 'desk is' : 'desks are'} free on this floor. They’re the green ones.`}
          {person && seat ? ` Ask ${firstName(person)} nicely.` : ''}
        </p>
      )}
    </Card>
  );
}
