import { useEffect, useMemo, useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Cascader,
  Column,
  Columns,
  DateInput,
  Flex,
  Icon,
  IconButton,
  Input,
  Numberinput,
  Paragraph,
  RadioCard,
  Radios,
  Span,
  StatusRegion,
  Strong,
  TimeGrid,
} from '@allxsmith/bestax-bulma';
import { Form, useForm } from '@allxsmith/bestax-forms';
import { focusIfLost } from '../blocks/lost-focus';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import { BothTimes } from '../composites/AgendaCard';
import {
  ChannelField,
  TITLE_MAX,
  WhoField,
  opensOnPress,
  useCallChannels,
} from '../composites/CallFields';
import { FreeTime } from '../composites/FreeTime';
import { TeamPage } from '../composites/TeamPage';
import { dayOf, fromDate, toDate } from '../composites/days';
import { callAddress, useHumbrook } from '../composites/humbrook';
import {
  dayBeside,
  daysFrom,
  inCorrow,
  inSaltern,
  lengthOf,
  onDay,
} from '../composites/times';
import { useMinute } from '../composites/useAgenda';
import { useWidth } from '../composites/useWidth';
import { counted, listed } from '../composites/words';
import {
  MINUTES_MAX,
  newId,
  planKey,
  plansIn,
  type KeptPlan,
} from '../data/agenda';
import { busyOn, isWeekend, timesFor, type Time } from '../data/busy';
import { ABOUT_ROOMS, ROOMS } from '../data/rooms';
import { pollsIn } from '../data/polls';
import { CORROW, minutesAt, momentOf } from '../data/zones';

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Say what it’s about, so they know what they’re coming to')
    .max(TITLE_MAX, `Keep it to ${TITLE_MAX} characters`),
  who: z.array(z.string()).min(1, 'Ask at least one person along'),
  minutes: z
    .number('Say how many minutes it takes')
    .min(5, 'Five minutes is the shortest')
    .max(MINUTES_MAX, `Keep it to ${MINUTES_MAX} minutes`),
  room: z.string().nullable(),
  channel: z.string(),
  readers: z.enum(['channel', 'people']),
  day: z.date('Pick a day'),
});

/** What's good or not so good about a time. */
function aboutTime({ needs, lunch }: Time, all: string) {
  const lunchText = lunch && `It’s lunch in ${lunch}.`;
  if (needs)
    return [
      needs === 'Desk time'
        ? 'Needs your desk time.'
        : `It goes over ${needs}.`,
      lunchText,
    ]
      .filter(Boolean)
      .join(' ');
  return `Suits ${all}${lunchText ? `. ${lunchText}` : ', inside everyone’s working day.'}`;
}

/** A call, planned for later: why, who, where, and a time that suits them. */
export function PlanCall() {
  const team = useTeam();
  const { kept } = useTeamView();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { person } = useHumbrook();
  const isPhone = useWidth() === 'phone';
  const channels = useCallChannels();
  const now = useMinute();
  const today = dayOf(now, CORROW);

  // A question of days that found one brings its own answers along.
  const [asked] = useState(() =>
    pollsIn(kept).find(({ id }) => id === params.get('poll'))
  );
  const askedAt = asked?.days.find(
    at => dayOf(at, CORROW) === params.get('day')
  );
  const form = useForm({
    schema,
    defaultValues: {
      title: asked?.title ?? '',
      who: asked?.who ?? [],
      minutes: Math.min(asked?.minutes ?? 30, MINUTES_MAX),
      room: 'long-table' as string | null,
      channel: asked?.channel ?? channels[0].id,
      readers: 'channel' as const,
      day: toDate(askedAt ? dayOf(askedAt, CORROW) : today),
    },
  });
  const [who, minutesTyped, room, channel, readers, date] = useWatch({
    control: form.control,
    name: ['who', 'minutes', 'room', 'channel', 'readers', 'day'],
  });
  const minutes = Math.min(Math.max(minutesTyped ?? 30, 5), MINUTES_MAX);
  const day = date ? fromDate(date) : today;
  const place = channels.find(({ id }) => id === channel);
  const everyone = useMemo(() => [team.me, ...who], [team.me, who]);
  const count = counted(everyone.length).toLowerCase();
  const all =
    everyone.length > 2
      ? `all ${count}`
      : everyone.length > 1
        ? 'you both'
        : 'you';

  const hours = useMemo(() => {
    const plans = plansIn(kept);
    return everyone.map(id => busyOn(day, id, team.me, plans));
  }, [day, everyone, kept, team.me]);
  const times = useMemo(
    () => timesFor(day, minutes, hours, now),
    [day, minutes, hours, now]
  );

  // The best time is picked until the visitor picks one.
  const [picked, setPicked] = useState(
    askedAt === undefined ? undefined : minutesAt(askedAt)
  );
  const [isOwn, setIsOwn] = useState(askedAt !== undefined);
  const isOffered = times.some(({ from }) => from === picked);
  const from = isOwn || isOffered ? picked : times[0]?.from;
  const at = from === undefined ? undefined : momentOf(day, from);
  const clashes = everyone.filter(
    (_, k) =>
      from !== undefined &&
      hours[k].some(
        one => !one.isSoft && one.from < from + minutes && from < one.to
      )
  );
  const [isMissing, setIsMissing] = useState(false);
  const isLate = at !== undefined && at < now;
  const hasTime = at !== undefined && !isLate;

  // A phone takes it in two steps, with the second one Back's.
  const step = isPhone ? (params.get('step') === '2' ? 2 : 1) : 0;
  const stepsRef = useRef<HTMLDivElement>(null);
  const lastStepRef = useRef(step);
  useEffect(() => {
    if (lastStepRef.current === step) return;
    lastStepRef.current = step;
    focusIfLost(
      stepsRef.current?.closest('.conversation')?.querySelector('h1')
    );
  }, [step]);
  const goOn = async () => {
    if (await form.trigger(['title', 'who', 'minutes']))
      void navigate('?step=2');
  };
  const ownRef = useRef<HTMLDivElement>(null);
  const pickOwn = () => {
    setIsOwn(true);
    setPicked(from);
    requestAnimationFrame(() =>
      ownRef.current
        ?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')
        ?.focus()
    );
  };

  const save = (values: z.output<typeof schema>) => {
    if (!hasTime) {
      setIsMissing(true);
      return;
    }
    const id = newId('plan');
    const plan: KeptPlan = {
      title: values.title,
      minutes: values.minutes,
      channel: values.readers === 'people' ? '' : values.channel,
      who: values.who,
      at,
      room: values.room ?? '',
    };
    team.keep(planKey(id), plan);
    void navigate(callAddress(id), { state: { isNew: true } });
  };
  const askInstead = (
    <Link
      to="/app/agenda/ask"
      state={{ title: form.getValues('title'), who, channel }}
    >
      ask which day suits
    </Link>
  );
  const isFixedDay = (next: string) => next < today || isWeekend(next);
  const turn = (by: 1 | -1) => {
    let next = daysFrom(day, by);
    while (isWeekend(next)) next = daysFrom(next, by);
    form.setValue('day', toDate(next));
    setIsMissing(false);
  };
  const before = (() => {
    let next = daysFrom(day, -1);
    while (isWeekend(next)) next = daysFrom(next, -1);
    return next;
  })();

  const what = (
    <div className="plan-fields">
      <Input
        label="What it’s about"
        bind={form.field('title')}
        maxLength={TITLE_MAX}
        autoComplete="off"
        placeholder="Launch day, hour by hour"
      />
      <WhoField bind={form.field('who')} />
      <Columns gap="3" mb="0">
        <Column size={5}>
          <Numberinput
            label="How many minutes"
            bind={form.field('minutes')}
            min={5}
            max={MINUTES_MAX}
            step={5}
            labels={{
              increase: 'Five minutes more',
              decrease: 'Five minutes less',
            }}
          />
        </Column>
        <Column>
          <Cascader
            label="Room"
            bind={form.field('room')}
            data={ROOMS}
            labels={{ separator: ', ' }}
            placeholder="No room"
            clearable
          />
        </Column>
      </Columns>
      <Paragraph className="is-quiet plan-room" textSize="7" mb="0">
        {room ? ABOUT_ROOMS[room] : 'Everyone joins from where they are.'}
      </Paragraph>
      <ChannelField bind={form.field('channel')} />
      <Radios
        label="Who can read along"
        className="live-call-cards"
        bind={form.field('readers')}
      >
        <RadioCard
          value="channel"
          title={
            <>
              <Icon name="eye" size="small" />
              Everyone in {place?.name}
            </>
          }
          description={`All ${place?.members.length} people, then or later.`}
        />
        <RadioCard
          value="people"
          title={
            <>
              <Icon name="lock" size="small" />
              Only {everyone.length > 1 ? `the ${count} of you` : 'you'}
            </>
          }
          description="Others see that you’re busy, and nothing else."
        />
      </Radios>
    </div>
  );

  const when = (
    <div className="plan-fields">
      <div>
        <Flex alignItems="flex-end" gap="2">
          <div className="plan-day">
            <DateInput
              {...opensOnPress}
              label="Day"
              bind={form.field('day')}
              locale="en-US"
              format={{
                weekday: isPhone ? 'short' : 'long',
                month: isPhone ? 'short' : 'long',
                day: 'numeric',
                year: isPhone ? undefined : 'numeric',
              }}
              editable={false}
              mobileNative={false}
              min={toDate(today)}
              shouldDisableDate={one => isFixedDay(fromDate(one))}
            />
          </div>
          <IconButton
            icon={<Icon name="chevron-left" />}
            aria-label="Day before"
            disabled={before < today}
            onClick={() => turn(-1)}
          />
          <IconButton
            icon={<Icon name="chevron-right" />}
            aria-label="Day after"
            onClick={() => turn(1)}
          />
        </Flex>
      </div>
      <FreeTime
        day={day}
        who={everyone}
        hours={hours}
        from={from}
        minutes={minutes}
      />
      {times.length > 0 && !isOwn && (
        <Radios
          label="Times that could work"
          className="live-call-cards"
          value={from === undefined ? undefined : String(from)}
          onChange={next => setPicked(Number(next))}
        >
          {times.map(time => (
            <RadioCard
              key={time.from}
              value={String(time.from)}
              title={<BothTimes at={momentOf(day, time.from)} />}
              description={aboutTime(time, all)}
            />
          ))}
        </Radios>
      )}
      {times.length === 0 && !isOwn && (
        <div className="live-call-note is-boxed">
          <Icon name="calendar-xmark" size="small" />
          <div>
            <Paragraph mb="1">
              <Strong>
                No {lengthOf(minutes)} {onDay(day, today)} suit {all}.
              </Strong>
            </Paragraph>
            <Paragraph mb="0">
              Try another day, fewer people or a shorter call.
            </Paragraph>
          </div>
        </div>
      )}
      {isOwn && (
        <div ref={ownRef}>
          <TimeGrid
            label="Your own time, in Corrow"
            value={from === undefined ? null : toLocal(day, from)}
            onChange={next =>
              next && setPicked(next.getHours() * 60 + next.getMinutes())
            }
            min="09:00"
            max="17:00"
            step={30}
            hourFormat="12"
            unselectableTimes={one =>
              momentOf(day, one.getHours() * 60 + one.getMinutes()) < now
            }
          />
          {clashes.length > 0 && (
            <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
              {listed(
                clashes.map(id =>
                  id === team.me ? 'You' : (person(id)?.first ?? id)
                )
              )}{' '}
              {clashes.length > 1 || clashes[0] === team.me ? 'are' : 'is'} busy
              then, and may come late.
            </Paragraph>
          )}
        </div>
      )}
      <Paragraph textSize="7" mb="0">
        {isOwn ? (
          <>
            Or{' '}
            <Button
              className="is-in-words"
              color="ghost"
              onClick={() => {
                setIsOwn(false);
                setPicked(undefined);
              }}
            >
              see the times that could work
            </Button>{' '}
            or {askInstead}.
          </>
        ) : (
          <>
            {times.length ? 'None of these? ' : 'You can also '}
            <Button className="is-in-words" color="ghost" onClick={pickOwn}>
              {times.length ? 'Pick' : 'pick'} a time yourself
            </Button>{' '}
            or {askInstead}.
          </>
        )}
      </Paragraph>
    </div>
  );

  const inPlace = place && readers === 'channel' ? ` and in ${place.name}` : '';
  const summary = hasTime ? (
    <>
      <Strong>
        {dayBeside(day, today)} at {inCorrow(at)}
      </Strong>
      , {inSaltern(at)} in Saltern Bay, for {lengthOf(minutes)}. It goes on the
      agenda{inPlace}.
    </>
  ) : isLate ? (
    'That time has gone. Pick a later one.'
  ) : (
    'Pick a time for it.'
  );

  return (
    <TeamPage
      icon="calendar-plus"
      name="Plan a call"
      about={
        step
          ? `Step ${step} of 2, ${step === 1 ? 'what and who' : 'when'}`
          : 'A reason, a length, and an hour that suits both workshops'
      }
      backTo={step === 2 ? '/app/agenda/plan' : '/app/agenda'}
      foot={
        <>
          {step !== 1 && (
            <Paragraph
              className={
                isMissing && !hasTime
                  ? 'plan-summary is-missing'
                  : 'plan-summary'
              }
              mb="0"
            >
              {summary}
            </Paragraph>
          )}
          {!isPhone && (
            <Button as={Link} to="/app/agenda" color="ghost">
              Cancel
            </Button>
          )}
          {step === 1 ? (
            <Button color="primary" onClick={() => void goOn()}>
              <Span>Find a time</Span>
              <Icon name="arrow-right" size="small" />
            </Button>
          ) : (
            <Button type="submit" form="plan-call" color="primary">
              <Icon name="calendar-plus" size="small" />
              <Span>Put it on the agenda</Span>
            </Button>
          )}
        </>
      }
    >
      <div ref={stepsRef}>
        <Form
          form={form}
          id="plan-call"
          aria-label="Plan a call"
          onSubmit={save}
          onInvalid={() => {
            if (step === 2) void navigate('/app/agenda/plan');
          }}
        >
          <Columns className="plan" gap="6" isDesktop>
            {step !== 2 && <Column>{what}</Column>}
            {step !== 1 && <Column>{when}</Column>}
          </Columns>
        </Form>
      </div>
      <StatusRegion
        items={isMissing && !hasTime ? [{ id: 'missing' }] : []}
        describe={() => 'It isn’t planned yet. Pick a time for it.'}
      />
    </TeamPage>
  );
}

/** A time of a day as the grid of times takes it, in the browser's own zone. */
function toLocal(day: string, minutes: number) {
  const date = toDate(day);
  date.setHours(Math.floor(minutes / 60), minutes % 60);
  return date;
}
