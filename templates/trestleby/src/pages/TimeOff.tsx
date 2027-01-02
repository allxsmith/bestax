import { useState } from 'react';
import { Button, Title } from '@allxsmith/bestax-bulma';
import {
  awayOn,
  firstName,
  inOn,
  leftOf,
  monthDay,
  office as desk,
  personOf,
  requestText,
  SAYS,
  several,
  shortDay,
  shortWeekday,
  TEAMS,
  TWO_WEEKS,
  useOffice,
  weekday,
  Word,
  word,
  daysFrom,
  type Person,
  type Request,
} from '../bakehouse';
import { Face } from '../composites/Face';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { RoomDialog, WriteForm } from '../composites/Write';

const isWaiting = ({ state }: Request) =>
  state === 'asked' || state === 'checking';

/** "All eight are in", unless somebody starts partway, which changes how many. */
const allIn = (counts: readonly number[]) =>
  counts.every(many => many === counts[0])
    ? `All ${word(counts[0]!)} are in `
    : 'Everybody is in ';

/** Who's away on each working day, a row for each person. */
function Weeks({ asked }: { asked: Request | undefined }) {
  const office = useOffice();
  const team = 'bake';
  const people = office.people.filter(
    each => each.team === team && each.joined <= TWO_WEEKS.at(-1)!
  );
  const asking = (id: string, day: string) =>
    office.requests.some(
      each =>
        isWaiting(each) && each.who === id && day >= each.from && day <= each.to
    );
  const stateOn = (each: Person, day: string) =>
    asking(each.id, day) ? 'asking' : awayOn(each, day) ? 'away' : undefined;
  const isAsked = (day: string) =>
    asked !== undefined && day >= asked.from && day <= asked.to;
  const least = (day: string) =>
    weekday(day) === 'Saturday' ? (TEAMS[team].leastOnSaturday ?? 0) : 0;
  const isAway = (day: string) => people.some(each => stateOn(each, day));
  const rest = TWO_WEEKS.filter(day => !isAway(day));
  return (
    <Sheet className="weeks">
      <div className="sheet-head">
        <Title as="h2" id="weeks">
          {TEAMS[team].name}, next two weeks
        </Title>
        <span className="is-quiet">
          {monthDay(TWO_WEEKS[0]!)} to {TWO_WEEKS.at(-1)!.slice(8)}
        </span>
      </div>
      <table aria-labelledby="weeks">
        <thead>
          <tr>
            <th scope="col">
              <span className="is-sr-only">Who</span>
            </th>
            {TWO_WEEKS.map(day => (
              <th
                key={day}
                scope="col"
                className={`${isAsked(day) ? 'is-asked' : ''} ${shortWeekday(day) === 'Mon' ? 'is-monday' : ''}`}
              >
                {shortWeekday(day)} <span>{Number(day.slice(8))}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {people.map(each => (
            <tr key={each.id}>
              <th scope="row">{each.name}</th>
              {TWO_WEEKS.map((day, at) => {
                const state = stateOn(each, day);
                const before = TWO_WEEKS[at - 1];
                const after = TWO_WEEKS[at + 1];
                return (
                  <td
                    key={day}
                    className={`${isAsked(day) ? 'is-asked' : ''} ${shortWeekday(day) === 'Mon' ? 'is-monday' : ''}`}
                  >
                    {state && (
                      <span
                        className={`off is-${state} ${before && stateOn(each, before) === state ? '' : 'is-first'} ${after && stateOn(each, after) === state ? '' : 'is-last'}`}
                      >
                        <span className="is-sr-only">
                          {state === 'asking' ? 'Asked for' : 'Away'}
                        </span>
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">{TEAMS[team].place}</th>
            {TWO_WEEKS.map(day => {
              const many = inOn(office, team, day);
              return (
                <td
                  key={day}
                  className={`${isAsked(day) ? 'is-asked' : ''} ${shortWeekday(day) === 'Mon' ? 'is-monday' : ''} ${many <= least(day) ? 'is-few' : ''}`}
                >
                  {many}
                </td>
              );
            })}
          </tr>
        </tfoot>
      </table>
      {/* On a phone, only the days somebody is away, a line each. */}
      <ul className="weeks-list">
        {TWO_WEEKS.filter(isAway).map(day => (
          <li key={day} className={isAsked(day) ? 'is-asked' : ''}>
            <strong>
              {shortWeekday(day)} {Number(day.slice(8))}
            </strong>
            <span className="weeks-who">
              {people
                .filter(each => stateOn(each, day))
                .map(each => (
                  <span
                    key={each.id}
                    className={`off is-${stateOn(each, day)}`}
                  >
                    {firstName(each.name)}
                    {stateOn(each, day) === 'asking' ? '?' : ''}
                  </span>
                ))}
            </span>
            <span>
              <strong>{inOn(office, team, day)}</strong> in
            </span>
          </li>
        ))}
      </ul>
      {rest.length > 0 && (
        <p className="weeks-rest is-quiet">
          {allIn(rest.map(day => inOn(office, team, day)))}
          {rest.length === TWO_WEEKS.length
            ? 'every day'
            : rest.length === 1
              ? 'on the other day'
              : 'on the other days'}
          .
        </p>
      )}
    </Sheet>
  );
}

function Answering({ asked }: { asked: Request }) {
  const office = useOffice();
  const [doing, setDoing] = useState<'swap' | 'no'>();
  const one = personOf(office, asked.who)!;
  const swap = asked.swap && personOf(office, asked.swap);
  const { least } = requestText(office, asked);
  const many = daysFrom(asked.from, asked.to) + 1;
  const name = firstName(one.name);
  const close = () => setDoing(undefined);
  return (
    <Sheet className="asked">
      <div className="asked-who">
        <Face name={one.name} look="waiting" />
        <p>
          <strong>{one.name}</strong>
          <span className="is-quiet">
            {many === 1 ? 'One day' : `${Word(many)} days`},{' '}
            {leftOf(one) - many} left after it
          </span>
        </p>
      </div>
      <blockquote>“{asked.note}”</blockquote>
      {least && <p>{least}</p>}
      {asked.state === 'checking' && swap && (
        <p className="is-quiet">
          You’ve asked about the swap. {name} will hear from you after that.
        </p>
      )}
      <div className="asked-does">
        <Button
          color="primary"
          isFullwidth
          onClick={() => {
            desk.answerDaysOff(asked.id, 'yes', '');
            say(`${name} has ${SAYS[one.says].their} ${weekday(asked.from)}.`);
          }}
        >
          Say yes
        </Button>
        {swap && asked.state === 'asked' && (
          <Button isFullwidth onClick={() => setDoing('swap')}>
            Ask about the swap
          </Button>
        )}
        <Button isFullwidth onClick={() => setDoing('no')}>
          Say no, and why
        </Button>
      </div>
      <RoomDialog
        title="Ask about the swap"
        isOpen={doing === 'swap'}
        onClose={close}
      >
        {swap && (
          <WriteForm
            to={SAYS[swap.says].them}
            label={`Your message to ${firstName(swap.name)}`}
            send={`Send it to ${firstName(swap.name)}`}
            onSend={words => {
              desk.write(swap.id, words);
              desk.answerDaysOff(asked.id, 'checking', words);
              say(`${firstName(swap.name)} has your question.`);
              close();
            }}
          />
        )}
      </RoomDialog>
      <RoomDialog
        title={`Tell ${name} no`}
        isOpen={doing === 'no'}
        onClose={close}
      >
        <WriteForm
          to={SAYS[one.says].them}
          label="Why not?"
          send={`Send it to ${name}`}
          onSend={words => {
            desk.answerDaysOff(asked.id, 'no', words);
            say(`${name} has your answer.`);
            close();
          }}
        />
      </RoomDialog>
    </Sheet>
  );
}

export function TimeOff() {
  const office = useOffice();
  const asked = office.requests.find(isWaiting);
  useKeptFocus(
    office.requests.map(({ id, state }) => `${id} ${state}`),
    () =>
      document.querySelector<HTMLElement>('.asked') ??
      document.querySelector<HTMLElement>('.weeks')
  );
  const head = asked
    ? requestText(office, asked)
    : {
        title: 'Nobody is waiting for a day off',
        text: 'Every request has had an answer.',
      };
  const answered = office.requests.filter(each => !isWaiting(each));
  return (
    <>
      <PageHead title={head.title} text={head.text} />
      <div className="site-row page is-weeks-off">
        <Weeks asked={asked} />
        <div className="page-side">
          {asked && <Answering key={asked.id} asked={asked} />}
          {answered.length > 0 && (
            <Sheet title="Answered">
              <ul className="away">
                {answered.map(({ id, who, from, to, state }) => {
                  const one = personOf(office, who)!;
                  return (
                    <li key={id}>
                      <Face name={one.name} look="soft" size="small" />
                      <strong>{one.name}</strong>
                      <span className="is-quiet">
                        {shortDay(from)}
                        {from === to
                          ? ''
                          : `, ${several(daysFrom(from, to) + 1, 'day')}`}
                        : {state}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Sheet>
          )}
        </div>
      </div>
    </>
  );
}
