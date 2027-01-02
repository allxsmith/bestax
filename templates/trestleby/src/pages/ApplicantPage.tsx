import { Fragment, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Icon,
  Input,
  Tag,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import {
  addDays,
  canRead,
  capital,
  dayAndTime,
  dayName,
  firstName,
  historyOf,
  hourly,
  isLate,
  jobOf,
  listed,
  ME,
  kindName,
  lastMet,
  monthDay,
  named,
  nextMeet,
  notesOn,
  office as desk,
  othersOn,
  owned,
  SAYS,
  seenBy,
  shortDay,
  SOURCES,
  TALK_QUESTIONS,
  TODAY,
  stillAsked,
  toWrite,
  useOffice,
  waitOf,
  whereText,
  whyNot,
  whoMeets,
  Word,
  type Answer,
  type Applicant,
  type Job,
  type MeetKind,
  type Office,
} from '../bakehouse';
import { Face } from '../composites/Face';
import { History } from '../composites/History';
import { say } from '../composites/Notice';
import { PageHead } from '../composites/PageHead';
import { Sheet } from '../composites/Sheet';
import { useKeptFocus } from '../composites/useKeptFocus';
import { message, RoomDialog, WriteForm } from '../composites/Write';
import { NotFound } from './NotFound';

const TONES = { Yes: 'is-yes', Mostly: 'is-mostly', 'Not yet': 'is-not-yet' };

/** "Dagmar and you" */
const namesOf = (office: Office, ids: readonly string[]) =>
  listed(ids.map(who => (who === ME ? 'you' : named(office, who))));

/** What everybody who was there wrote, question by question. */
function Notes({
  one,
  job,
  kind,
}: {
  one: Applicant;
  job: Job;
  kind: MeetKind;
}) {
  const office = useOffice();
  const isTrial = kind === 'trial';
  const title = isTrial
    ? 'What people saw on the trial shift'
    : 'What people heard in the talk';
  const { they, them, have } = SAYS[one.says];
  const coming = nextMeet(one);
  if (!lastMet(one, kind))
    return coming?.kind === kind ? (
      <Sheet title={title}>
        <p className="is-quiet">
          {capital(they)} {have} a {kindName(kind)}{' '}
          {dayAndTime(coming.on, coming.at)}, with{' '}
          {namesOf(office, coming.with)}. Notes come after it.
        </p>
      </Sheet>
    ) : null;
  // A talk nobody wrote about has nothing to add once there's a trial shift.
  if (!stillAsked(one).includes(kind) && !notesOn(one, kind).length)
    return null;
  const notes = notesOn(one, kind);
  const missing = toWrite(one, kind);
  const isHidden = !canRead(one, kind);
  const questions = isTrial ? job.questions : TALK_QUESTIONS;
  return (
    <Sheet title={title} className="notes">
      {isHidden ? (
        <p className="is-quiet">
          {notes.length
            ? `${listed(notes.map(({ by }) => named(office, by)))} ${notes.length === 1 ? 'has' : 'have'} written. You’ll see it once you’ve sent yours, so nobody leans on anybody.`
            : 'Nobody has written yet.'}
        </p>
      ) : (
        <>
          <p className="is-quiet">
            Each person’s own words. They’re never added up.
          </p>
          {questions.map((question, at) => (
            <section key={question}>
              <Title as="h3">{question}</Title>
              <ul>
                {notes.map(({ by, answers }) => (
                  <li key={by}>
                    <Tag className={`said ${TONES[answers[at]!.said]}`}>
                      {answers[at]!.said}
                    </Tag>
                    <p>
                      <strong>{named(office, by)}.</strong> {answers[at]!.saw}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
      {missing.map(who => {
        const to = `/hiring/${one.job}/${one.id}/notes/${who}`;
        const name = named(office, who);
        const writer = office.people.find(({ id }) => id === who)!;
        const wasReminded = one.reminded.includes(who);
        return (
          <div key={who} className="missing">
            <Icon name="eye-slash" variant="regular" />
            <p>
              <strong>
                {who === ME
                  ? 'You haven’t written yours yet'
                  : `${name} hasn’t written ${SAYS[writer.says].theirs} yet`}
              </strong>
              <span className="is-quiet">
                {who === ME
                  ? `Write what you heard from ${them}, in your own words.`
                  : wasReminded
                    ? `Reminded today. The form is on ${SAYS[writer.says].their} phone.`
                    : `${capital(SAYS[writer.says].they)} can’t see these until ${SAYS[writer.says].they} ${SAYS[writer.says].have}, so nobody leans on anybody.`}
              </span>
            </p>
            {who === ME || wasReminded ? (
              <Button as={Link} to={to}>
                {who === ME ? 'Write yours' : `See ${owned(name)} form`}
              </Button>
            ) : (
              <Button
                onClick={() => {
                  desk.remind(one.id, who);
                  say(
                    `${name} has a reminder on ${SAYS[writer.says].their} phone.`
                  );
                }}
              >
                Remind {SAYS[writer.says].them}
              </Button>
            )}
          </div>
        );
      })}
    </Sheet>
  );
}

const day = z
  .string()
  .regex(/^\d{4}-\d\d-\d\d$/, 'Pick a day')
  .refine(on => on >= TODAY, 'Pick a day that’s still to come');

/** Asks somebody in, or back: a day, a time, who'll be there, and the words. */
function AskForm({
  one,
  kind,
  onSend,
}: {
  one: Applicant;
  kind: MeetKind;
  onSend: (given: Answer, message: string) => void;
}) {
  const office = useOffice();
  const { them } = SAYS[one.says];
  const job = jobOf(office, one.job)!;
  const booked = nextMeet(one);
  const isMoved = booked?.kind === kind;
  const form = useForm({
    schema: z.object({
      on: day,
      at: z.string().regex(/^\d\d:\d\d$/, 'Pick a time'),
      message: message(them),
    }),
    defaultValues: {
      on: isMoved ? booked.on : addDays(TODAY, 2),
      at: isMoved
        ? booked.at
        : kind === 'talk'
          ? '14:00'
          : job.id === 'night-baker'
            ? '22:00'
            : '08:00',
      message: '',
    },
  });
  // The day decides who can be there.
  const there = whoMeets(office, one, kind, form.watch('on') || TODAY);
  return (
    <Form
      form={form}
      onSubmit={({ on, at, message: words }) =>
        onSend(
          {
            kind: 'ask',
            meet: {
              kind,
              on,
              at,
              with: whoMeets(office, one, kind, on),
            },
            what: isMoved
              ? `Casey moved the ${kindName(kind)} to ${shortDay(on)}`
              : `Casey asked ${them} ${kind === 'talk' ? 'in for a talk' : 'to a paid trial shift'}`,
          },
          words
        )
      }
    >
      <p className="is-quiet">
        With {namesOf(office, there)}.
        {kind === 'trial' && ' It’s paid, like any other shift.'}
      </p>
      <div className="field-pair">
        <Input label="Day" type="date" min={TODAY} bind={form.field('on')} />
        <Input label="Time" type="time" bind={form.field('at')} />
      </div>
      <TextArea
        label={`What you’d like to say to ${them}`}
        rows={5}
        bind={form.field('message')}
      />
      <FormSubmit color="primary" isFullwidth>
        Send it to {firstName(one.name)}
      </FormSubmit>
    </Form>
  );
}

function OfferForm({
  one,
  job,
  onSend,
}: {
  one: Applicant;
  job: Job;
  onSend: (given: Answer, message: string) => void;
}) {
  const { them } = SAYS[one.says];
  const form = useForm({
    schema: z
      .object({
        pay: z
          .string()
          .trim()
          .regex(/^\$?\d{1,3}(\.\d\d)?$/, 'Enter dollars an hour, like 21.50')
          .transform(text => Number(text.replace('$', '')))
          .refine(pay => pay >= 10, 'That’s too little for an hour'),
        start: day,
        by: day,
        message: message(them),
      })
      .refine(({ by, start }) => by < start, {
        path: ['by'],
        message: 'They need to answer before they start',
      }),
    defaultValues: {
      pay: job.pay.toFixed(2),
      start: '2027-03-01',
      by: addDays(TODAY, 7),
      message: '',
    },
  });
  return (
    <Form
      form={form}
      onSubmit={({ pay, start, by, message: words }) =>
        onSend(
          {
            kind: 'offer',
            pay,
            start,
            by,
            what: `Casey sent ${them} an offer`,
          },
          words
        )
      }
    >
      <Input
        label="Pay for an hour"
        inputMode="decimal"
        autoComplete="off"
        iconLeftName="dollar-sign"
        bind={form.field('pay')}
      />
      <div className="field-pair">
        <Input
          label="First day"
          type="date"
          min={TODAY}
          bind={form.field('start')}
        />
        <Input
          label="Answer by"
          type="date"
          min={TODAY}
          bind={form.field('by')}
        />
      </div>
      <TextArea
        label={`What you’d like to say to ${them}`}
        rows={5}
        bind={form.field('message')}
      />
      <FormSubmit color="primary" isFullwidth>
        Send the offer
      </FormSubmit>
    </Form>
  );
}

/** Everybody else on the path hears first, and then the chair gets a name. */
function Seating({ one }: { one: Applicant }) {
  const office = useOffice();
  const others = othersOn(office, one);
  const unread = others.filter(({ isRead }) => !isRead);
  const ready = others.filter(({ isRead }) => isRead);
  const [isWriting, setIsWriting] = useState(false);
  const name = firstName(one.name);
  const { theirs } = SAYS[one.says];
  if (!others.length)
    return (
      <>
        <p>Everybody else on this path has had an answer.</p>
        <Button
          color="primary"
          isFullwidth
          className="is-tall"
          onClick={() => {
            desk.seat(one.id);
            say(
              `The chair is ${owned(name)}. ${monthDay(one.offer!.start)} is the first day.`
            );
          }}
        >
          Give {name} the chair
        </Button>
      </>
    );
  return (
    <>
      <p>
        {Word(others.length)} {others.length === 1 ? 'person is' : 'people are'}{' '}
        still on this path. They hear from you first, and then the chair is{' '}
        {theirs}.
      </p>
      <ul className="others">
        {others.map(each => (
          <li key={each.id}>
            <Face name={each.name} look="soft" size="small" />
            <Link to={`/hiring/${each.job}/${each.id}`}>{each.name}</Link>
            <span className="is-quiet">
              {each.isRead ? 'Ready for an answer' : 'Not read yet'}
            </span>
          </li>
        ))}
      </ul>
      {ready.length > 0 && (
        <Button
          color="primary"
          isFullwidth
          className="is-tall"
          onClick={() => setIsWriting(true)}
        >
          Write to{' '}
          {ready.length === 1
            ? firstName(ready[0]!.name)
            : `these ${ready.length}`}
        </Button>
      )}
      {unread.length > 0 && (
        <p className="is-quiet">
          A no isn’t offered until you’ve opened what somebody sent.
        </p>
      )}
      <RoomDialog
        title="The chair is taken"
        isOpen={isWriting}
        onClose={() => setIsWriting(false)}
      >
        <WriteForm
          to="them"
          label="What you’d like to say"
          send={`Send it to ${ready.length === 1 ? firstName(ready[0]!.name) : `all ${ready.length}`}`}
          onSend={words => {
            for (const each of ready)
              desk.answer(
                each.id,
                {
                  kind: 'no',
                  what: `Casey told ${SAYS[each.says].them} the chair is taken`,
                },
                words
              );
            say(
              `${listed(ready.map(each => firstName(each.name)))} ${ready.length === 1 ? 'has' : 'have'} your answer.`
            );
            setIsWriting(false);
          }}
        >
          <p className="is-quiet">
            To {listed(ready.map(each => each.name))}, one message each.
          </p>
        </WriteForm>
      </RoomDialog>
    </>
  );
}

function Next({ one, job }: { one: Applicant; job: Job }) {
  const office = useOffice();
  const [doing, setDoing] = useState<MeetKind | 'offer' | 'no'>();
  const name = firstName(one.name);
  const { them, they } = SAYS[one.says];
  const close = () => setDoing(undefined);
  const send = (given: Answer, words: string) => {
    desk.answer(one.id, given, words);
    say(`${name} has your answer.`);
    close();
  };
  if (one.ended) return null;
  const hasOffer = one.offer !== undefined;
  const noOffer = whyNot(office, one, 'Offer');
  const taken = othersOn(office, one).find(each => each.offer);
  const meet = nextMeet(one);
  const step = one.hasSaidYes ? 'yes' : hasOffer ? 'offer' : one.stage;
  return (
    <Sheet title="What’s next?" className="next" id="next">
      {/* Each step has buttons of its own. Shared, the one just pressed would
          become the next step's, and a second press would take that too. */}
      <Fragment key={step}>
        {one.hasSaidYes ? (
          <Seating one={one} />
        ) : hasOffer ? (
          <>
            <p>
              {hourly(one.offer!.pay)}, from {monthDay(one.offer!.start)}.{' '}
              {capital(they)} {they === 'they' ? 'answer' : 'answers'} by{' '}
              {dayName(one.offer!.by)}.
            </p>
            <Button
              color="primary"
              isFullwidth
              className="is-tall"
              onClick={() => {
                desk.reply(one.id, true);
                say(`${name} said yes.`);
              }}
            >
              <Icon name="check" />
              <span>{capital(they)} said yes</span>
            </Button>
            <Button
              isFullwidth
              className="is-tall"
              onClick={() => {
                desk.reply(one.id, false);
                say(`${name} said no, and is off the path.`);
              }}
            >
              {capital(they)} said no
            </Button>
          </>
        ) : (
          <>
            {meet && (
              <p>
                {meet.kind === 'trial' ? 'The trial shift' : 'The talk'} is{' '}
                {dayAndTime(meet.on, meet.at)}.
              </p>
            )}
            {one.stage === 'New' || one.stage === 'Talk' ? (
              <Button
                color="primary"
                isFullwidth
                className="is-tall"
                onClick={() => setDoing(one.stage === 'New' ? 'talk' : 'trial')}
              >
                <span>
                  {one.stage === 'New'
                    ? `Ask ${them} in to talk`
                    : 'Offer a trial shift'}
                </span>
                <Icon name="arrow-right" />
              </Button>
            ) : (
              <Button
                color="primary"
                isFullwidth
                className="is-tall"
                disabled={Boolean(noOffer)}
                aria-describedby={noOffer ? 'no-offer' : undefined}
                onClick={() => setDoing('offer')}
              >
                <span>Write an offer</span>
                <Icon name="arrow-right" />
              </Button>
            )}
            {noOffer && one.stage !== 'New' && one.stage !== 'Talk' && (
              <p id="no-offer" className="is-quiet">
                {taken
                  ? `${firstName(taken.name)} has an offer for this chair, so nobody else can have one yet.`
                  : 'An offer needs two people’s notes on the trial shift.'}
              </p>
            )}
            {one.stage !== 'New' && (
              <Button
                isFullwidth
                className="is-tall"
                onClick={() =>
                  setDoing(
                    meet?.kind ?? (one.stage === 'Talk' ? 'talk' : 'trial')
                  )
                }
              >
                <Icon name="calendar" variant="regular" />
                <span>
                  {meet
                    ? 'Change the day'
                    : `Ask ${them} ${lastMet(one, one.stage === 'Talk' ? 'talk' : 'trial') ? 'back' : 'in'}`}
                </span>
              </Button>
            )}
            <Button
              isFullwidth
              className="is-tall"
              onClick={() => setDoing('no')}
            >
              <Icon name="xmark" />
              <span>Say no, kindly</span>
            </Button>
            <p className="is-quiet">
              You write the answer, and a person sends it. Nothing goes out by
              itself.
            </p>
          </>
        )}
      </Fragment>
      <RoomDialog
        title={
          doing === 'trial'
            ? `A trial shift for ${name}`
            : `A talk with ${name}`
        }
        isOpen={doing === 'talk' || doing === 'trial'}
        onClose={close}
      >
        <AskForm
          one={one}
          kind={doing === 'trial' ? 'trial' : 'talk'}
          onSend={send}
        />
      </RoomDialog>
      <RoomDialog
        title={`An offer for ${name}`}
        isOpen={doing === 'offer'}
        onClose={close}
      >
        <OfferForm one={one} job={job} onSend={send} />
      </RoomDialog>
      <RoomDialog
        title={`Tell ${name} no`}
        isOpen={doing === 'no'}
        onClose={close}
      >
        <WriteForm
          to={them}
          label={`What you’d like to say to ${them}`}
          send={`Send it to ${name}`}
          onSend={words =>
            send({ kind: 'no', what: `Casey told ${them} no` }, words)
          }
        >
          <p className="is-quiet">
            Say why, if you can, and thank {them} for coming this far.
          </p>
        </WriteForm>
      </RoomDialog>
    </Sheet>
  );
}

export function ApplicantPage() {
  const { job: jobId = '', applicant = '' } = useParams();
  const office = useOffice();
  const { hash } = useLocation();
  const one = office.applicants.find(
    each => each.id === applicant && each.job === jobId
  );
  const job = jobOf(office, jobId);
  const id = one?.id;
  const isGone = Boolean(one?.ended);
  const pageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (id) desk.opened(id);
  }, [id]);
  // "Answer" on a card goes to what can be answered.
  useEffect(() => {
    if (hash === '#next')
      pageRef.current
        ?.querySelector('.next')
        ?.scrollIntoView({ block: 'center' });
  }, [hash, id]);
  useKeptFocus(
    [
      one?.ended?.how ?? 'open',
      String(one?.waitingSince),
      String(one?.hasSaidYes),
      ...(one?.reminded ?? []).map(who => `reminded ${who}`),
      ...(one ? othersOn(office, one).map(each => each.id) : []),
      ...(one && !one.reminded.length ? ['nobody reminded'] : []),
    ],
    () =>
      pageRef.current?.querySelector<HTMLElement>('.next') ??
      pageRef.current?.querySelector<HTMLElement>('.page-side .sheet')
  );
  if (!one || !job) return <NotFound />;
  const { they, them, have } = SAYS[one.says];
  const source =
    one.from === 'known' && one.knownBy
      ? `${named(office, one.knownBy)} knows ${them}`
      : SOURCES[one.from];
  const facts = [
    ...job.asks.map((name, at) => [name, one.told[at]!] as const),
    ['Found us', source] as const,
  ];
  return (
    <div ref={pageRef}>
      <PageHead
        back={{ to: `/hiring/${job.id}`, name: job.title }}
        title={one.name}
        text={whereText(one)}
        face={
          <Face
            name={one.name}
            size="large"
            look={
              isLate(one)
                ? 'late'
                : waitOf(one) === undefined
                  ? 'soft'
                  : 'waiting'
            }
          />
        }
      />
      <div className="site-row page is-two">
        <div className="page-main">
          <Notes one={one} job={job} kind="trial" />
          <Notes one={one} job={job} kind="talk" />
          <Sheet title={`What ${they} told us`}>
            <dl className="facts">
              {facts.map(([name, text]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </Sheet>
        </div>
        <div className="page-side">
          <Next key={one.id} one={one} job={job} />
          <Sheet title="So far">
            <History entries={historyOf(office, one)} dayText={shortDay} />
          </Sheet>
          <Sheet title="Who can see this">
            <p className="is-quiet">
              {seenBy(office, one)}. It’s deleted six months after the chair is
              filled, unless {they} {have === 'have' ? 'ask' : 'asks'} sooner.
              {isGone ? '' : ' You can change that.'}
            </p>
          </Sheet>
        </div>
      </div>
    </div>
  );
}
