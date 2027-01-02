import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { z } from 'zod';
import { Button, Icon, Input, Select, TextArea } from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  awayText,
  capital,
  DAYS_OFF,
  firstName,
  hasStarted,
  leftOf,
  listed,
  longMonthYear,
  ME,
  monthDay,
  monthYear,
  named,
  office as desk,
  onDay,
  owned,
  personOf,
  SAYS,
  TODAY,
  useOffice,
  type Change,
  type Person,
} from '../bakehouse';
import { Face } from '../composites/Face';
import { History } from '../composites/History';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { RoomDialog, WriteForm } from '../composites/Write';
import { NotFound } from './NotFound';

/** Something that changes for somebody, and who still has to say yes. */
function ChangeCard({ change }: { change: Change }) {
  const office = useOffice();
  const [isAsking, setIsAsking] = useState(false);
  const { by, needs, yeses, what } = change;
  const cardClass = `change-${change.id}`;
  useKeptFocus([String(yeses)], () =>
    document.querySelector<HTMLElement>(`.${cardClass}`)
  );
  const asker = named(office, by);
  const isMine = needs[yeses] === ME;
  const isDone = yeses >= needs.length;
  const next = needs[yeses];
  const steps = [
    { id: 'asked', name: `${asker} asked`, state: 'done' },
    ...needs.map((who, at) => ({
      id: who,
      name: named(office, who),
      state: at < yeses ? 'done' : at === yeses ? 'now' : 'later',
    })),
  ];
  const isPay = what === 'Pay';
  // Casey, whoever asked and the owner, and nobody else.
  const seers = [...new Set([ME, by, 'ludlow-pryce'])];
  return (
    <Sheet
      title={
        isDone
          ? 'A change that has its yes'
          : isMine
            ? 'A change that needs a yes'
            : `A change waiting for ${next === ME ? 'you' : named(office, next!)}`
      }
      className={`change ${cardClass} ${isMine ? 'is-mine' : ''}`}
    >
      <div className="change-sides">
        <p>
          <span className="is-quiet">Now</span>
          <strong>{change.now}</strong>
        </p>
        <Icon name="arrow-right" />
        <p>
          <span className="is-quiet">From {monthDay(change.from)}</span>
          <strong>{change.next}</strong>
        </p>
      </div>
      <p>
        {asker} asked: “{change.why}”
      </p>
      <ol className="change-steps">
        {steps.map(({ id, name, state }, at) => (
          <li key={id} className={`is-${state}`}>
            <span className="change-step" aria-hidden="true">
              {state === 'done' ? <Icon name="check" size="small" /> : at + 1}
            </span>
            <strong>{name}</strong>
            <span className="is-sr-only">
              {state === 'done'
                ? at
                  ? ', said yes'
                  : ''
                : state === 'now'
                  ? ', next'
                  : ', after that'}
            </span>
          </li>
        ))}
      </ol>
      {isMine && (
        <div className="change-does">
          <Button
            color="primary"
            onClick={() => {
              desk.agree(change.id);
              const after = needs[yeses + 1];
              say(
                after
                  ? `That’s your yes. ${named(office, after)} is next.`
                  : 'That’s the last yes it needed.'
              );
            }}
          >
            Say yes
          </Button>
          <Button onClick={() => setIsAsking(true)}>Ask {asker}</Button>
        </div>
      )}
      {isPay && (
        <p className="is-quiet change-lock">
          <Icon name="lock" size="small" />
          <span>
            Only{' '}
            {listed(
              seers.map(who => (who === ME ? 'you' : named(office, who)))
            )}{' '}
            see pay.
          </span>
        </p>
      )}
      <RoomDialog
        title={`Ask ${asker}`}
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
      >
        <WriteForm
          to="a line"
          label="What would you like to know?"
          send={`Send it to ${asker}`}
          onSend={words => {
            desk.write(by, words);
            say(`${asker} has your question. The change waits for your yes.`);
            setIsAsking(false);
          }}
        />
      </RoomDialog>
    </Sheet>
  );
}

const line = (most: number, missing: string) =>
  z.string().trim().min(1, missing).max(most, `Keep it to ${most} letters`);

function ChangeForm({
  person,
  onClose,
}: {
  person: Person;
  onClose: () => void;
}) {
  const form = useForm({
    schema: z.object({
      what: z.enum(['Pay', 'Job', 'Hours']),
      now: line(40, 'Say how it is today'),
      next: line(40, 'Say what it should be'),
      from: z
        .string()
        .regex(/^\d{4}-\d\d-\d\d$/, 'Pick a day')
        .refine(day => day >= TODAY, 'Pick a day that’s still to come'),
      why: line(160, 'Say why, for whoever says yes'),
    }),
    defaultValues: {
      what: 'Job' as Change['what'],
      now: person.job,
      next: '',
      from: '2027-03-01',
      why: '',
    },
  });
  return (
    <Form
      form={form}
      onSubmit={given => {
        desk.propose({ ...given, who: person.id });
        say('It’s with Ludlow now.');
        onClose();
      }}
    >
      <Select label="What changes?" bind={form.field('what')}>
        <option>Job</option>
        <option>Hours</option>
        <option>Pay</option>
      </Select>
      <div className="field-pair">
        <Input label="Now" autoComplete="off" bind={form.field('now')} />
        <Input label="After" autoComplete="off" bind={form.field('next')} />
      </div>
      <Input label="From" type="date" min={TODAY} bind={form.field('from')} />
      <TextArea label="Why?" rows={3} bind={form.field('why')} />
      <FormSubmit color="primary" isFullwidth>
        Ask Ludlow for a yes
      </FormSubmit>
    </Form>
  );
}

/** "Joined as a driver", and only "Joined" where the job isn't said that way. */
const joinedAs = (job: string) =>
  /(baker|driver|lead)$/i.test(job)
    ? `Joined as a ${job.toLowerCase()}`
    : 'Joined';

export function PersonPage() {
  const { person: id = '' } = useParams();
  const office = useOffice();
  const one = personOf(office, id);
  return one ? <Record key={id} one={one} /> : <NotFound />;
}

function Record({ one }: { one: Person }) {
  const office = useOffice();
  const [dialog, setDialog] = useState<'write' | 'change'>();
  const close = () => setDialog(undefined);
  const name = firstName(one.name);
  const { they, them, their, theyre } = SAYS[one.says];
  const isHere = hasStarted(one);
  const isMe = one.id === ME;
  const away = awayText(one);
  const lead = one.lead && named(office, one.lead);
  const changes = office.changes.filter(({ who }) => who === one.id);
  const joined = {
    on: one.joined,
    what: isHere ? joinedAs(one.job) : 'First day',
  };
  return (
    <>
      <PageHead
        back={{ to: '/people', name: 'Everyone' }}
        title={one.name}
        text={
          isHere
            ? `${one.job}, since ${longMonthYear(one.joined)}.${lead ? ` ${lead === 'You' ? 'You look' : `${lead} looks`} after ${isMe ? 'your' : their} week.` : ''}${away ? ` ${away}.` : ''}`
            : `${one.job}. Starts ${onDay(one.joined).replace(/^on /, 'on ')}.`
        }
        face={<Face name={one.name} size="large" look={away ? 'soft' : 'in'} />}
      >
        {!isMe && (
          <Button onClick={() => setDialog('write')}>
            <Icon name="envelope" variant="regular" />
            <span>Write to {them}</span>
          </Button>
        )}
        {isHere ? (
          <Button onClick={() => setDialog('change')}>
            <Icon name="file-lines" variant="regular" />
            <span>Change something</span>
          </Button>
        ) : (
          <Button as={Link} to={`/people/${one.id}/first-week`} color="primary">
            {owned(name)} first week
          </Button>
        )}
      </PageHead>
      <div className="site-row page is-record">
        {changes.map(change => (
          <ChangeCard key={change.id} change={change} />
        ))}
        {one.goals.length > 0 && (
          <Sheet title={`What ${theyre} working toward`}>
            <ul className="goals">
              {one.goals.map(({ name: goal, text, done, of }) => (
                <li key={goal}>
                  <div>
                    <strong>{goal}</strong>
                    <span className="is-quiet">
                      {done} of {of}
                    </span>
                  </div>
                  <span className="is-quiet">{text}</span>
                  <span className="goal-steps" aria-hidden="true">
                    {Array.from({ length: of }, (_, at) => (
                      <span key={at} className={at < done ? 'is-done' : ''} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
        <Sheet
          title="Last check-in"
          aside={
            one.checkIn && (
              <span className="is-quiet">{monthDay(one.checkIn.on)}</span>
            )
          }
        >
          {one.checkIn ? (
            <div className="check-in">
              <p>
                <strong>{capital(they)} said:</strong> {one.checkIn.said}
              </p>
              <p>
                <strong>{lead} said:</strong> {one.checkIn.answered}
              </p>
              <p className="is-quiet">
                The next one is {monthDay(one.checkIn.next)}. They both see
                what’s written.
              </p>
            </div>
          ) : (
            <p className="is-quiet nothing">
              Nothing is written up yet.{' '}
              {lead &&
                `${lead === 'You' ? 'You have' : `${lead} has`} the next one.`}
            </p>
          )}
        </Sheet>
        <Sheet
          title={
            isHere ? `Since ${isMe ? 'you' : they} joined` : 'Still to come'
          }
        >
          <History
            entries={[...(isHere ? one.past : []), joined]}
            dayText={isHere ? monthYear : monthDay}
          />
          <p className="days-left">
            <span>Days off left this year</span>
            <strong>
              {leftOf(one)} of {DAYS_OFF}
            </strong>
          </p>
        </Sheet>
      </div>
      <RoomDialog
        title={`Write to ${name}`}
        isOpen={dialog === 'write'}
        onClose={close}
      >
        <WriteForm
          to={them}
          label="Your message"
          send={`Send it to ${name}`}
          onSend={words => {
            desk.write(one.id, words);
            say(`${name} has your message.`);
            close();
          }}
        />
      </RoomDialog>
      <RoomDialog
        title={`A change for ${name}`}
        isOpen={dialog === 'change'}
        onClose={close}
      >
        <ChangeForm person={one} onClose={close} />
      </RoomDialog>
    </>
  );
}
