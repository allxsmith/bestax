import { Link } from 'react-router';
import { Checkbox, Title } from '@allxsmith/bestax-bulma';
import type { Thing } from '../board';
import { KeyList, KEYS } from '../composites/Keys';
import { MiniShelf } from '../composites/MiniShelf';
import { NextStep } from '../composites/NextStep';
import { Card, Needs, Strip, Wall } from '../composites/Page';
import { useDone } from '../composites/useDone';
import { useTitle } from '../hooks';
import {
  currentShelf,
  dueSentence,
  isLate,
  loads,
  needsFirst,
  personOf,
  shelfOf,
  waitingFor,
} from '../reading';
import { useWork } from '../work';
import { capital, daysOn, firstName, many, mondayOf, shortDay } from '../write';

const greeting = (time: number) =>
  time < 12 * 60 ? 'Morning' : time < 17 * 60 ? 'Afternoon' : 'Evening';

export function Mine() {
  const { board } = useWork();
  const { tick, bar } = useDone();
  useTitle('My work');
  const you = personOf(board, board.you);
  const today = board.now.date;
  const tomorrow = daysOn(today, 1);
  const sunday = daysOn(mondayOf(today), 6);
  const mine = board.things
    .filter(
      ({ who, stage, shelf }) =>
        who === you.id && stage !== 'done' && shelf !== null
    )
    .sort((a, b) => (a.due ?? '9999').localeCompare(b.due ?? '9999'));
  const groupOf = ({ due }: Thing) => {
    if (due === null || due > sunday) return 'After that';
    if (due < today) return 'Late';
    return due <= tomorrow ? 'Today and tomorrow' : 'Later this week';
  };
  const first = mine.find(thing => !needsFirst(board, thing).length);
  const held = first && waitingFor(board, first)[0];
  const load = loads(board, currentShelf(board)).find(
    ({ person }) => person.id === you.id
  )!;

  return (
    <>
      <Wall
        title={`${greeting(board.now.time)}, ${firstName(you.name)}. ${first ? `${first.title}.` : mine.length ? 'You’re waiting for others.' : 'Your shelf is clear.'}`}
        lead={
          first
            ? `${capital(dueSentence(board, first))}, it takes ${first.days === 1 ? 'a day' : many(first.days, 'day')}${held ? `, and “${held.title}” waits for it` : ''}.`
            : mine.length
              ? 'Everything with your name on it needs something else first.'
              : 'There’s nothing left with your name on it.'
        }
        actions={first ? <NextStep thing={first} size="medium" /> : undefined}
      />
      <div className="page">
        <div className="split is-wide-first">
          <Card className="mine">
            {bar}
            {[
              'Late',
              'Today and tomorrow',
              'Later this week',
              'After that',
            ].map(name => {
              const things = mine.filter(thing => groupOf(thing) === name);
              return things.length ? (
                <section key={name}>
                  <Title as="h2" className="head-4">
                    {name}
                  </Title>
                  <ul className="lines">
                    {things.map(thing => (
                      <li key={thing.n} data-thing={thing.n}>
                        <Checkbox
                          aria-label={`Mark ${thing.title} done`}
                          checked={false}
                          onChange={() => void tick(thing)}
                        />
                        <Strip thing={thing} />
                        <div className="line-words">
                          <Link to={`/things/${thing.n}`}>{thing.title}</Link>
                          <p className="is-quiet is-small">
                            {many(thing.days, 'day')}
                            {thing.did ? `, ${thing.did} done` : ''}
                          </p>
                          <Needs thing={thing} />
                        </div>
                        <span
                          className={`line-due ${isLate(board, thing) ? 'is-late' : 'is-quiet'}`}
                        >
                          {name === 'After that'
                            ? shelfOf(board, thing.shelf)!.name
                            : thing.due
                              ? shortDay(thing.due)
                              : 'No date yet'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null;
            })}
            {mine.length ? null : (
              <p className="nothing">
                Everything you had is done. You could take something off a full
                shelf.
              </p>
            )}
          </Card>
          <div className="stacked">
            <Card title="Your shelf">
              <MiniShelf load={load} />
            </Card>
            <Card title="Without the mouse" className="mine-keys">
              <KeyList keys={KEYS} />
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
