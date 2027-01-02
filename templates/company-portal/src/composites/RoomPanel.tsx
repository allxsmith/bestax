import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  Button,
  Icon,
  IconButton,
  Input,
  Select,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import { focusIfLost } from '../blocks/lost-focus';
import { HALVES, SHUTS } from '../data/bookings';
import { NOW, shortTime, timeWords } from '../data/clock';
import type { Room } from '../data/floors';
import { ME, PEOPLE, firstName, personOf } from '../data/people';
import { bookRoom, cancelBooking, getState, useStore } from '../data/store';
import {
  bookingWords,
  busyPeople,
  clashIn,
  nextFree,
  whereWords,
} from '../data/where';
import { Face } from './Face';
import { Card } from './Parts';

export type Time = { from: number; to: number };

const list = new Intl.ListFormat('en-US');

/** A meeting room: when, who's coming, and whether they can. */
export function RoomPanel({
  room,
  say,
  onTime,
}: {
  room: Room;
  say: (text: string) => void;
  /** The time in the form, while it isn't booked yet. */
  onTime: (time: Time | null) => void;
}) {
  const { bookings } = useStore();
  const [made, setMade] = useState<string | null>(null);
  const doneRef = useRef<HTMLDivElement>(null);
  const booking = bookings.find(({ id }) => id === made);
  const mine = bookings.filter(
    each => each.isMine && each.room === room.id && each !== booking
  );
  const giveBack = (id: string) => {
    cancelBooking(id);
    setMade(null);
    say(`${room.name} is free again`);
    document.getElementById('main')?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (made) doneRef.current?.focus();
  }, [made]);
  return (
    <Card className="pick-panel" aria-label={room.name}>
      <Title as="h2" className="hd is-name" mb="0">
        {room.name}
      </Title>
      <p className="is-quiet">{room.about}</p>
      {!room.seats ? (
        <p className="note is-plain">
          {room.note ? `${room.note}. ` : ''}You don’t need to book this one.
        </p>
      ) : booking ? (
        <div ref={doneRef} tabIndex={-1} className="pile">
          <p className="note is-good">
            <b>{room.name} is yours</b> from {bookingWords(booking)}.{' '}
            {booking.who.length > 1
              ? `${list.format(booking.who.filter(id => id !== ME).map(id => firstName(personOf(id)!)))} will get a note.`
              : 'Just you, so far.'}
          </p>
          <Button onClick={() => giveBack(booking.id)}>Give it back</Button>
        </div>
      ) : (
        <RoomForm room={room} onBooked={setMade} onTime={onTime} />
      )}
      {mine.length > 0 && (
        <ul className="rows is-plain is-inset">
          {mine.map(each => (
            <li key={each.id}>
              <span>
                <b>{bookingWords(each)}</b>
                <span className="is-quiet is-small">Yours already</span>
              </span>
              <Button
                size="small"
                aria-label={`Give it back, ${bookingWords(each)}`}
                onClick={() => giveBack(each.id)}
              >
                Give it back
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const schemaFor = (room: Room) =>
  z
    .object({
      from: z.string(),
      to: z.string(),
      title: z.string().trim(),
    })
    .superRefine(({ from, to }, context) => {
      const add = (path: 'from' | 'to', message: string) =>
        context.addIssue({ code: 'custom', path: [path], message });
      if (Number(to) <= Number(from))
        return add('to', 'Pick an end after the start');
      const clash = clashIn(
        getState().bookings,
        room.id,
        Number(from),
        Number(to)
      );
      if (clash)
        add(
          'from',
          `${clash.isMine ? 'You have' : `${clash.title} has`} it ${bookingWords(clash)}`
        );
    });

function RoomForm({
  room,
  onBooked,
  onTime,
}: {
  room: Room;
  onBooked: (id: string) => void;
  onTime: (time: Time | null) => void;
}) {
  const state = useStore();
  const { bookings } = state;
  const [who, setWho] = useState([ME, 'priya-lanyon', 'esme-quarrie']);
  const [first] = useState(() => nextFree(bookings, room.id));
  const schema = useMemo(() => schemaFor(room), [room]);
  const form = useForm({
    schema,
    mode: 'onChange',
    defaultValues: {
      from: String(first.from),
      to: String(first.to),
      title: '',
    },
  });
  const now = useWatch({ control: form.control });
  const from = Number(now.from);
  const to = Number(now.to);
  const isTime = to > from;
  useEffect(() => {
    onTime(to > from ? { from, to } : null);
    return () => onTime(null);
  }, [from, to, onTime]);
  // Either end can make a clash or clear one, so both are checked together.
  const { trigger } = form;
  useEffect(() => {
    void trigger(['from', 'to']);
  }, [from, to, bookings, trigger]);
  const busy = isTime ? busyPeople(bookings, who, from, to) : [];
  const away = who.flatMap(id => {
    const person = personOf(id)!;
    return whereWords(person, state).isIn ? [] : [person];
  });
  const isFull = who.length >= room.seats!;
  const addRef = useRef<HTMLSelectElement>(null);
  return (
    <Form
      form={form}
      className="pile"
      onSubmit={values =>
        onBooked(
          bookRoom({
            room: room.id,
            from: Number(values.from),
            to: Number(values.to),
            title: values.title || 'Your meeting',
            who,
          })
        )
      }
    >
      <fieldset className="choices">
        <legend className="label">When</legend>
        <div className="two">
          <Select
            bind={form.field('from')}
            aria-label="From"
            isFullwidth
            onChange={event => {
              // The end keeps its distance as the start moves.
              const next = Number(event.target.value);
              const end = Math.min(SHUTS, next + Math.max(0.5, to - from));
              form.setValue('to', String(end), { shouldValidate: true });
            }}
          >
            {HALVES.filter(time => time > NOW && time < SHUTS).map(time => (
              <option key={time} value={time}>
                {timeWords(time)}
              </option>
            ))}
          </Select>
          <Select bind={form.field('to')} aria-label="Until" isFullwidth>
            {HALVES.filter(time => time > NOW + 0.5).map(time => (
              <option key={time} value={time}>
                {timeWords(time)}
              </option>
            ))}
          </Select>
        </div>
      </fieldset>
      <fieldset className="choices">
        <legend className="label">Who’s coming</legend>
        <ul className="coming">
          {who.map(id => {
            const person = personOf(id)!;
            return (
              <li key={id}>
                <Face person={person} size={32} />
                <span>{id === ME ? 'You' : firstName(person)}</span>
                {id !== ME && (
                  <IconButton
                    type="button"
                    size="small"
                    icon={<Icon name="xmark" size="small" />}
                    aria-label={`Take ${firstName(person)} out`}
                    onClick={() => {
                      setWho(who.filter(each => each !== id));
                      // In a full room the select is off until this shows.
                      requestAnimationFrame(() => focusIfLost(addRef.current));
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
        <Select
          ref={addRef}
          aria-label="Add someone"
          isFullwidth
          value=""
          disabled={isFull}
          onChange={event => {
            if (event.target.value) setWho([...who, event.target.value]);
          }}
        >
          <option value="">
            {isFull ? 'That’s every seat' : 'Add someone'}
          </option>
          {PEOPLE.filter(({ id }) => !who.includes(id)).map(person => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </Select>
      </fieldset>
      <Input
        bind={form.field('title')}
        label={
          <>
            What’s it for? <Span className="is-optional">Optional</Span>
          </>
        }
        placeholder="August repeats"
      />
      <div aria-live="polite">
        {isTime &&
          (busy.length + away.length > 0 ? (
            <p className="note is-warm">
              {[
                ...busy.map(
                  ({ id, booking }) =>
                    `${id === ME ? `You’re` : `${firstName(personOf(id)!)} is`} in ${booking.title} until ${shortTime(booking.to)}.`
                ),
                ...away.map(
                  person =>
                    `${firstName(person)} isn’t in. ${person.away ?? ''}.`
                ),
              ].join(' ')}
            </p>
          ) : (
            <p className="note is-good">
              {who.length === 1
                ? 'You’re free then.'
                : who.length === 2
                  ? 'You’re both free then, and in the building.'
                  : `All ${WORDS[who.length] ?? who.length} of you are free then, and in the building.`}
            </p>
          ))}
      </div>
      <FormSubmit color="primary" isFullwidth>
        Book {room.name}
        {isTime ? ` until ${shortTime(to)}` : ''}
      </FormSubmit>
    </Form>
  );
}

const WORDS = [
  '',
  '',
  '',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
];
