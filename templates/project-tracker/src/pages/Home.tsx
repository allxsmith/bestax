import { useState } from 'react';
import { Link } from 'react-router';
import { Box, Button, Title } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { Plank } from '../composites/art';
import { BookPopover, Flat } from '../composites/Book';
import { keepFocus } from '../composites/keepFocus';
import { MiniShelf } from '../composites/MiniShelf';
import { NextStep } from '../composites/NextStep';
import { Card, Strip, Views, Wall } from '../composites/Page';
import { Shelf } from '../composites/Shelf';
import { useIsWide, useTitle } from '../hooks';
import {
  currentShelf,
  firstThings,
  layShelf,
  loads,
  reasonFor,
  shelfAfter,
} from '../reading';
import { useWork } from '../work';
import {
  capital,
  count,
  firstName,
  listed,
  many,
  manyWords,
  span,
  workdays,
} from '../write';

/** The shelf on a narrow screen: one tall pile, with the bookend across it. */
function Pile() {
  const { board } = useWork();
  const { on, off, over, room, free } = layShelf(board, currentShelf(board));
  const books = (things: typeof on) =>
    [...things].reverse().map(thing => (
      <li key={thing.n}>
        <BookPopover thing={thing}>
          <Flat thing={thing} unit={23} />
        </BookPopover>
      </li>
    ));
  return (
    <div className="tall-pile">
      {off.length ? (
        <div className="tall-off">
          <strong className="shelf-over">
            {many(over, 'day')} {over === 1 ? 'doesn’t' : 'don’t'} fit
          </strong>
          <ol aria-label="What doesn’t fit">{books(off)}</ol>
        </div>
      ) : null}
      <p className="tall-end">
        {many(room, 'day')} is full
        {free && !off.length ? `, and ${free} are free` : ''}
      </p>
      <ol className="tall-on" aria-label="On the shelf">
        {books(on)}
      </ol>
      <Plank />
    </div>
  );
}

/** Who'd still have more than they can do, in a sentence. */
function stillOver(over: { name: string; days: number }[]) {
  if (!over.length) return null;
  const isEven = over.every(({ days }) => days === over[0]!.days);
  const names = over.map(({ name }) => firstName(name));
  return isEven
    ? `${listed(names)} would still have ${manyWords(over[0]!.days, 'day')} too many${over.length > 1 ? ' each' : ''}.`
    : `${listed(over.map(({ name, days }) => `${firstName(name)} (${days})`))} would still have days too many.`;
}

/** What to take off so the rest fits, and what that leaves. */
function MakeItFit() {
  const { board, send } = useWork();
  const [moved, setMoved] = useState<Pick<Thing, 'n' | 'due'>[]>([]);
  const shelf = currentShelf(board);
  const next = shelfAfter(board, shelf);
  const { off, free } = layShelf(board, shelf);
  const left = loads(board, shelf)
    .map(({ person, over, things }) => ({
      name: person.name,
      days:
        over -
        things
          .filter(thing => off.includes(thing))
          .reduce((total, { days }) => total + days, 0),
    }))
    .filter(({ days }) => days > 0);
  const them =
    off.length === 1
      ? 'it'
      : off.length === 2
        ? 'both'
        : `all ${count(off.length)}`;

  if (!off.length)
    return (
      <Box className="slab fit">
        <Title as="h2" className="head-3">
          It fits now
        </Title>
        <p>
          {free
            ? `There are ${many(free, 'day')} to spare.`
            : 'Every day is taken.'}{' '}
          {stillOver(left)?.replace('would still have', 'still have') ??
            'Nobody has more than they can do.'}
        </p>
        <div className="fit-foot">
          {moved.length ? (
            <Button
              isRounded
              size="large"
              onClick={async event => {
                const went = await keepFocus(
                  event.currentTarget,
                  send(
                    to =>
                      to.move(
                        moved.map(({ n }) => n),
                        {
                          shelf: shelf.id,
                          before: null,
                          dues: Object.fromEntries(
                            moved.map(({ n, due }) => [n, due])
                          ),
                        }
                      ),
                    `${moved.length === 1 ? 'It’s' : 'They’re'} back on this shelf.`
                  )
                );
                if (went) setMoved([]);
              }}
            >
              Put {moved.length === 1 ? 'it' : 'them'} back
            </Button>
          ) : null}
          <Link to="/next">See the next shelf</Link>
        </div>
      </Box>
    );
  const room = next && layShelf(board, next);
  return (
    <Box className="slab fit">
      <Title as="h2" className="head-3">
        Make it fit
      </Title>
      {room ? (
        <p>
          Move {off.length === 1 ? 'this' : `these ${count(off.length)}`} to the{' '}
          {next.name.toLowerCase()}.{' '}
          {room.free
            ? `It has ${many(room.free, 'day')} free.`
            : 'It’s full as well.'}
        </p>
      ) : (
        <p>There’s no shelf after this one, so these have to wait.</p>
      )}
      <ul className="fit-list">
        {off.map(thing => (
          <li key={thing.n}>
            <Strip thing={thing} />
            <Link to={`/things/${thing.n}`}>{thing.title}</Link>
            <span className="figure">{many(thing.days, 'day')}</span>
          </li>
        ))}
      </ul>
      <Button
        color="primary"
        isRounded
        isFullwidth
        size="large"
        onClick={async event => {
          const went = await keepFocus(
            event.currentTarget,
            send(
              to =>
                to.move(
                  off.map(({ n }) => n),
                  { shelf: next?.id ?? null }
                ),
              `Moved. ${off.length === 1 ? 'It’s' : 'They’re'} ${next ? `on the ${next.name.toLowerCase()}` : 'waiting'}, and this one fits.`
            )
          );
          if (went) setMoved(off.map(({ n, due }) => ({ n, due })));
        }}
      >
        Move {them}
      </Button>
      <p className="fit-note">The total fits then. {stillOver(left)}</p>
    </Box>
  );
}

export function Home() {
  const { board } = useWork();
  const isWide = useIsWide();
  useTitle('Shelf');
  const shelf = currentShelf(board);
  const { over, free, room, total } = layShelf(board, shelf);
  const weeks = Math.ceil(workdays(shelf.starts, shelf.ends).length / 5);
  const first = firstThings(board).slice(0, 3);
  const all = loads(board, shelf);
  const idle = all.filter(({ isDone }) => isDone).map(({ person }) => person);
  return (
    <>
      <Wall
        over={`${board.project}, ${shelf.name.toLowerCase()}, ${span(shelf.starts, shelf.ends)}`}
        title={
          over
            ? `It won’t all fit. ${capital(manyWords(over, 'day'))} ${over === 1 ? 'has' : 'have'} to come off.`
            : free
              ? `It all fits, with ${manyWords(free, 'day')} to spare.`
              : 'It all fits, and every day is taken.'
        }
        lead={`The ${count(board.people.length)} of you have ${room} working days in ${manyWords(weeks, 'week')}. There are ${total} on the shelf.`}
        actions={<Views at="/" />}
      >
        {isWide ? <Shelf shelf={shelf} /> : <Pile />}
        <p className="areas">
          {board.areas.map(({ id, name, color }) => (
            <span key={id} className="area">
              <i style={{ background: color }} />
              {name}
            </span>
          ))}
          <span>
            A book’s {isWide ? 'width' : 'height'} is the days it takes. Color
            fills it as the work gets done.
          </span>
        </p>
      </Wall>
      <div className="page">
        <div className="split is-first-wide">
          <Card title="Do these first">
            {first.length ? (
              <ol className="firsts">
                {first.map((thing, index) => (
                  <li key={thing.n} data-thing={thing.n}>
                    <span className="first-number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <Strip thing={thing} />
                    <div>
                      <Link to={`/things/${thing.n}`}>{thing.title}</Link>
                      <p className="is-quiet">{reasonFor(board, thing)}</p>
                    </div>
                    <NextStep thing={thing} isShort isPlain />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="nothing">
                Everything that can be started has been. What’s left waits for
                something else.
              </p>
            )}
          </Card>
          <MakeItFit />
        </div>
        <Card
          className="whose"
          title="Whose shelf is full"
          note={
            idle.length
              ? `${listed(idle.map(({ name }) => firstName(name)))} ${idle.length > 1 ? 'have' : 'has'} finished, and could take one.`
              : undefined
          }
        >
          <ul className="minis">
            {all.map(load => (
              <li key={load.person.id}>
                <MiniShelf load={load} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
