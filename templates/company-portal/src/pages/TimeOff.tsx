import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import {
  Button,
  Buttons,
  Calendar,
  Icon,
  Input,
  SegmentedControl,
  Span,
  StatusRegion,
  Title,
  type DateRangeValue,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { Face } from '../composites/Face';
import { sayIt, useSay } from '../composites/hooks';
import { Card, Heading, PageTitle } from '../composites/Parts';
import {
  TODAY,
  countWords,
  dateOf,
  dayOf,
  isWeekend,
  spanWords,
  workdaysFrom,
} from '../data/clock';
import { ME, firstName, personOf } from '../data/people';
import {
  answerLeave,
  askForLeave,
  awayOn,
  cancelLeave,
  daysOf,
  useStore,
  type Leave,
} from '../data/store';

const many = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`;
/** Days that are something already. */
const EVENTS: Record<string, string> = {
  '2027-07-03': 'Party',
  '2027-06-17': 'Good meetings',
};

export function TimeOff() {
  const state = useStore();
  const [params, setParams] = useSearchParams();
  const isTeam = params.get('whose') === 'team';
  const [range, setRange] = useState<DateRangeValue>([
    dateOf('2027-07-19'),
    dateOf('2027-07-23'),
  ]);
  const [said, say] = useSay();

  const marks = (day: string) =>
    awayOn(state.leave, day).filter(({ who }) => isTeam || who !== ME);

  return (
    <>
      <PageTitle
        title="Time off"
        aside={
          <SegmentedControl
            aria-label="Whose"
            color="primary"
            hasAddons
            value={isTeam ? 'team' : 'me'}
            onChange={whose =>
              setParams(whose === 'team' ? { whose } : {}, {
                replace: true,
                preventScrollReset: true,
              })
            }
          >
            <SegmentedControl.Segment value="me">Mine</SegmentedControl.Segment>
            <SegmentedControl.Segment value="team">
              My team
            </SegmentedControl.Segment>
          </SegmentedControl>
        }
      />
      <StatusRegion items={said} describe={sayIt} />
      <div className="with-side">
        <Card className="month">
          <Calendar
            aria-label={isTeam ? 'Who is away' : 'Pick the days you want off'}
            isFullwidth
            selectionMode="range"
            value={isTeam ? [null, null] : range}
            onChange={setRange}
            readOnly={isTeam}
            color="primary"
            defaultMonth={dateOf('2027-07-01')}
            min={dateOf(TODAY)}
            max={dateOf('2027-12-31')}
            firstDayOfWeek={1}
            nearbyMonthDays={false}
            getDayLabel={(date, label) => {
              const day = dayOf(date);
              const mine = state.leave.find(
                each => each.who === ME && awayOn([each], day).length > 0
              );
              return [
                label,
                EVENTS[day],
                mine &&
                  (mine.state === 'booked' ? 'you’re off' : 'you’ve asked'),
                ...marks(day).map(
                  ({ who }) => `${firstName(personOf(who)!)} is away`
                ),
              ]
                .filter(Boolean)
                .join(', ');
            }}
            dayTemplate={date => {
              const day = dayOf(date);
              const mine =
                !isTeam &&
                state.leave.find(
                  each => each.who === ME && awayOn([each], day).length > 0
                );
              return (
                <span
                  className={`month-day${isWeekend(day) ? ' is-weekend' : ''}${mine ? ` is-${mine.state}` : ''}`}
                >
                  {EVENTS[day] && (
                    <span className="month-word">{EVENTS[day]}</span>
                  )}
                  {marks(day)
                    .slice(0, 2)
                    .map(({ id, who }) => (
                      <span key={id} className="month-who">
                        <Face person={personOf(who)!} size={20} />
                        <span>{firstName(personOf(who)!)}</span>
                      </span>
                    ))}
                </span>
              );
            }}
          />
        </Card>
        {isTeam ? (
          <TeamSide say={say} />
        ) : (
          <MySide
            range={range}
            onSent={() => setRange([null, null])}
            say={say}
          />
        )}
      </div>
    </>
  );
}

function MySide({
  range: [from, to],
  onSent,
  say,
}: {
  range: DateRangeValue;
  onSent: () => void;
  say: (text: string) => void;
}) {
  const { leave } = useStore();
  const { taken, booked, asked, left } = daysOf(leave);
  const [note, setNote] = useState('');
  const mine = leave.filter(({ who }) => who === ME);
  const yoursRef = useRef<HTMLDivElement>(null);

  const first = from && dayOf(from);
  const last = first && dayOf(to ?? from);
  const days = first && last ? workdaysFrom(first, last) : [];
  const overlap = mine.find(each =>
    days.some(day => awayOn([each], day).length > 0)
  );
  const clashes = leave
    .filter(({ who, state: is }) => who !== ME && is !== 'no')
    .map(each => ({
      each,
      both: days.filter(day => awayOn([each], day).length > 0).length,
    }))
    .filter(({ both }) => both > 0);
  const problem =
    days.length === 0
      ? 'Those are days off already. Pick some working days.'
      : overlap
        ? `You’ve got ${spanWords(overlap.from, overlap.to)} already.`
        : days.length > left
          ? `That’s ${many(days.length)} and you have ${left} left.`
          : '';

  const parts = [
    [taken, 'taken', 'is-gone'],
    [booked, 'booked', 'is-booked'],
    ...(asked ? ([[asked, 'asked for', 'is-asked']] as const) : []),
    [left, 'left', 'is-left'],
  ] as const;

  return (
    <div className="pile is-loose">
      <Card>
        <p className="is-quiet">Days left in 2027</p>
        <p className="hd big-number">{left}</p>
        <div className="share-bar is-slim" aria-hidden="true">
          {parts.map(([count, word, tone]) => (
            <span key={word} className={tone} style={{ flexGrow: count }} />
          ))}
        </div>
        <ul className="legend">
          {parts.map(([count, word, tone]) => (
            <li key={word} className={tone}>
              {count} {word}
            </li>
          ))}
        </ul>
      </Card>
      <Card className="pile" aria-label="Ask for days off">
        {first && last ? (
          <>
            <Heading>{spanWords(first, last)}</Heading>
            <div aria-live="polite" className="pile is-tight">
              {problem ? (
                <p className="note is-warm">{problem}</p>
              ) : (
                <p className="lead">
                  <b>{many(days.length)}.</b> You’d have {left - days.length}{' '}
                  left.
                </p>
              )}
              {!problem &&
                clashes.map(({ each, both }) => (
                  <p key={each.id} className="note is-warm has-icon">
                    <Icon name="user-group" />
                    <span>
                      {firstName(personOf(each.who)!)}{' '}
                      {each.state === 'asked' ? 'has asked for' : 'is away'}{' '}
                      {spanWords(each.from, each.to)}. You’d both be away for{' '}
                      {countWords(both)} {both === 1 ? 'day' : 'days'}.
                    </span>
                  </p>
                ))}
            </div>
            <form
              className="pile"
              onSubmit={event => {
                event.preventDefault();
                if (problem) return;
                askForLeave(first, last, note.trim() || undefined);
                say(
                  `Sent to Ramona. ${many(days.length)}, ${spanWords(first, last)}`
                );
                setNote('');
                onSent();
                requestAnimationFrame(() => focusIfLost(yoursRef.current));
              }}
            >
              <Input
                label={
                  <>
                    A note for Ramona{' '}
                    <Span className="is-optional">Optional</Span>
                  </>
                }
                placeholder="Somewhere with no signal"
                value={note}
                onChange={event => setNote(event.target.value)}
              />
              <Button
                type="submit"
                color="primary"
                isFullwidth
                isDisabled={Boolean(problem)}
              >
                Ask for {many(days.length)}
              </Button>
            </form>
          </>
        ) : (
          <>
            <Heading>When would you like?</Heading>
            <p>Pick the first day on the calendar, then the last one.</p>
          </>
        )}
      </Card>
      <Card>
        <div ref={yoursRef} tabIndex={-1}>
          <Heading>Yours so far</Heading>
        </div>
        <ul className="rows is-plain is-inset">
          {mine.map(each => (
            <li key={each.id}>
              <span>
                <b>{spanWords(each.from, each.to)}</b>
                <span className="is-quiet is-small">
                  {many(workdaysFrom(each.from, each.to).length)}.{' '}
                  {each.state === 'booked' ? 'Booked' : 'Ramona has it'}
                </span>
              </span>
              <Button
                size="small"
                aria-label={`Cancel ${spanWords(each.from, each.to)}`}
                onClick={() => {
                  cancelLeave(each.id);
                  say(`${spanWords(each.from, each.to)} is cancelled`);
                  requestAnimationFrame(() => focusIfLost(yoursRef.current));
                }}
              >
                Cancel
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function TeamSide({ say }: { say: (text: string) => void }) {
  const { leave } = useStore();
  const asks = leave.filter(
    ({ who, state: is }) => who !== ME && is === 'asked'
  );
  const away = leave
    .filter(({ state: is }) => is === 'booked')
    .sort((a, b) => a.from.localeCompare(b.from));
  const awayRef = useRef<HTMLDivElement>(null);
  const answer = (each: Leave, is: 'booked' | 'no') => {
    answerLeave(each.id, is);
    const name = firstName(personOf(each.who)!);
    say(is === 'booked' ? `You said yes to ${name}` : `You said no to ${name}`);
  };
  const countRef = useRef(asks.length);
  useEffect(() => {
    if (asks.length < countRef.current) focusIfLost(awayRef.current);
    countRef.current = asks.length;
  }, [asks.length]);
  return (
    <div className="pile is-loose">
      {asks.map(each => {
        const person = personOf(each.who)!;
        const both = leave.filter(
          other =>
            other.id !== each.id &&
            other.state !== 'no' &&
            other.from <= each.to &&
            other.to >= each.from
        );
        return (
          <Card
            key={each.id}
            className="pile"
            aria-label={`${person.name}’s time off`}
          >
            <div className="who is-big">
              <Face person={person} size={56} />
              <div>
                <Title as="h2" className="hd is-card" mb="0">
                  {firstName(person)} would like {spanWords(each.from, each.to)}
                </Title>
                <p className="is-quiet is-small">
                  {many(workdaysFrom(each.from, each.to).length)}. Ramona leaves
                  the studio’s calendar to you
                </p>
              </div>
            </div>
            {each.note && <p className="note is-plain">{each.note}</p>}
            <p>
              {both.length === 0
                ? 'Nobody else in the team is away then.'
                : `${new Intl.ListFormat('en-US').format(
                    both.map(({ who }) =>
                      who === ME ? 'You' : firstName(personOf(who)!)
                    )
                  )} would be away for some of it too.`}
            </p>
            <Buttons mb="0">
              <Button color="primary" onClick={() => answer(each, 'booked')}>
                <Icon name="check" />
                <Span>Say yes</Span>
              </Button>
              <Button onClick={() => answer(each, 'no')}>Say no</Button>
            </Buttons>
          </Card>
        );
      })}
      <Card>
        <div ref={awayRef} tabIndex={-1}>
          <Heading>Coming up</Heading>
        </div>
        <ul className="pile is-tight">
          {away.map(({ id, who, from, to }) => {
            const person = personOf(who)!;
            return (
              <li key={id} className="who">
                <Face person={person} />
                <div>
                  <b>{who === ME ? 'You' : person.name}</b>
                  <p className="is-quiet is-small">{spanWords(from, to)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
}
