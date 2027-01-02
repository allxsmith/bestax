import { useRef, type ReactNode } from 'react';
import { useWatch } from 'react-hook-form';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Box,
  Button,
  Buttons,
  Column,
  Columns,
  DateTimeInput,
  EmptyState,
  Icon,
  Input,
  MultiDateInput,
  Numberinput,
  Paragraph,
  Span,
  StatusRegion,
  TimeInput,
  Title,
} from '@allxsmith/bestax-bulma';
import { Form, useForm } from '@allxsmith/bestax-forms';
import { focusIfLost } from '../blocks/lost-focus';
import { useTeam, useTeamView } from '../blocks/scripted-team';
import {
  ChannelField,
  TITLE_MAX,
  WhoField,
  opensOnPress,
  useCallChannels,
} from '../composites/CallFields';
import { PollTable, countsOf, type PollRow } from '../composites/PollTable';
import { TeamPage } from '../composites/TeamPage';
import { dayOf, fromDate, longDay, toDate } from '../composites/days';
import { addressOf, useHumbrook } from '../composites/humbrook';
import { daysFrom, inCorrow, inSaltern, lengthOf } from '../composites/times';
import { keptBy, useMinute } from '../composites/useAgenda';
import { usePoll } from '../composites/usePoll';
import { useWidth } from '../composites/useWidth';
import { counted, listed } from '../composites/words';
import {
  BACK_AT,
  MINUTES_MAX,
  newId,
  nudgeKey,
  pollKey,
  type KeptPoll,
} from '../data/agenda';
import { isWeekend } from '../data/busy';
import { bestOf, type Poll } from '../data/polls';
import { CORROW, momentOf } from '../data/zones';

const MOST_DAYS = 5;

const schema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Say what it’s about, so they know what they’re answering')
    .max(TITLE_MAX, `Keep it to ${TITLE_MAX} characters`),
  who: z.array(z.string()).min(1, 'Ask at least one person'),
  days: z
    .array(z.date())
    .min(2, 'Pick at least two days, so there’s a choice')
    .max(MOST_DAYS, `Keep it to ${MOST_DAYS} days`),
  from: z.date('Say when it would start'),
  minutes: z
    .number('Say how many minutes it takes')
    .min(5, 'Five minutes is the shortest')
    .max(MINUTES_MAX, `Keep it to ${MINUTES_MAX} minutes`),
  channel: z.string(),
  by: z.date('Say when you need the answers'),
});

const minutesOf = (time: Date) => time.getHours() * 60 + time.getMinutes();
/** A moment on Corrow's clock, from what a picker shows. */
const fromPicker = (date: Date) => momentOf(fromDate(date), minutesOf(date));
const atClock = (day: string, hour: number) => {
  const date = toDate(day);
  date.setHours(hour);
  return date;
};

/** "2 hours from 1:00 PM, 10:00 AM in Saltern Bay. Answers by Wednesday at 5:00 PM." */
const aboutPoll = ({
  minutes,
  days,
  by,
}: Pick<KeptPoll, 'minutes' | 'days' | 'by'>) =>
  `${lengthOf(minutes)}${days.length ? ` from ${inCorrow(days[0])}, ${inSaltern(days[0])} in Saltern Bay` : ''}. Answers by ${longDay(dayOf(by, CORROW)).split(',')[0]} at ${inCorrow(by)}.`;

/** What a question of days looks like, where it's asked and as it's written. */
function PollCard({
  poll,
  about,
  rows,
  children,
}: {
  poll: Pick<KeptPoll, 'title' | 'minutes' | 'days' | 'by'>;
  about: string;
  rows: PollRow[];
  children?: ReactNode;
}) {
  return (
    <Box className="poll" mb="0">
      <div className="poll-head">
        <span className="conversation-icon" aria-hidden="true">
          <Icon name="calendar-check" />
        </span>
        <div>
          <Title as="h2" textSize="6" mb="0">
            {poll.title}
          </Title>
          <Paragraph className="is-quiet" textSize="7" mb="0">
            {about} {aboutPoll(poll)}
          </Paragraph>
        </div>
      </div>
      {poll.days.length > 0 && (
        <PollTable title={poll.title} days={poll.days} rows={rows} />
      )}
      {children}
    </Box>
  );
}

function AskForm() {
  const team = useTeam();
  const navigate = useNavigate();
  const { person } = useHumbrook();
  const channels = useCallChannels();
  const today = dayOf(useMinute(), CORROW);
  // What was typed in the plan that found no hour.
  const from = (useLocation().state ?? {}) as {
    title?: string;
    who?: string[];
    channel?: string;
  };
  const isPhone = useWidth() === 'phone';
  const form = useForm({
    schema,
    defaultValues: {
      title: from.title ?? '',
      who: from.who ?? [],
      days: [] as Date[],
      from: atClock(today, 13),
      minutes: 60,
      channel: from.channel ?? channels[0].id,
      by: atClock(daysFrom(today, 1), 17),
    },
  });
  const [title, who, days, start, minutes, channel, by] = useWatch({
    control: form.control,
    name: ['title', 'who', 'days', 'from', 'minutes', 'channel', 'by'],
  });
  const shape = (picked: Date[], time: Date | null) =>
    picked
      .map(date => momentOf(fromDate(date), time ? minutesOf(time) : 13 * 60))
      .sort((a, b) => a - b);
  const place = channels.find(({ id }) => id === channel)?.name;

  const ask = (values: z.output<typeof schema>) => {
    const moments = shape(values.days, values.from);
    const until = fromPicker(values.by);
    if (until <= team.getTime() || until > moments[0]) {
      form.setError(
        'by',
        {
          message:
            until > moments[0]
              ? 'They’d answer after the first of the days. Pick a sooner time.'
              : 'That time has gone. Pick a later one.',
        },
        { shouldFocus: true }
      );
      return;
    }
    const id = newId('poll');
    const poll: KeptPoll = {
      title: values.title,
      minutes: values.minutes,
      channel: values.channel,
      who: values.who,
      days: moments,
      by: until,
    };
    team.keep(pollKey(id), poll);
    void navigate(`/app/agenda/ask/${id}`);
  };

  return (
    <TeamPage
      icon="calendar-check"
      name="Ask which day suits"
      about="For when no hour works for everyone"
      backTo="/app/agenda"
      foot={
        <>
          <Paragraph className="plan-summary" mb="0">
            It goes in {place}, with everyone’s answers as they come.
          </Paragraph>
          {!isPhone && (
            <Button as={Link} to="/app/agenda" color="ghost">
              Cancel
            </Button>
          )}
          <Button type="submit" form="ask-days" color="primary">
            <Icon name="paper-plane" size="small" />
            <Span>Ask them</Span>
          </Button>
        </>
      }
    >
      <Form
        form={form}
        id="ask-days"
        aria-label="Ask which day suits"
        onSubmit={ask}
      >
        <Columns className="plan" gap="6" isDesktop>
          <Column>
            <div className="plan-fields">
              <Input
                label="What it’s about"
                bind={form.field('title')}
                maxLength={TITLE_MAX}
                autoComplete="off"
                placeholder="Photo day for the Haywain"
              />
              <WhoField bind={form.field('who')} />
              <MultiDateInput
                label="Days that could work"
                bind={form.field('days')}
                inline
                locale="en-US"
                min={toDate(daysFrom(today, 1))}
                maxSelected={MOST_DAYS}
                shouldDisableDate={date => isWeekend(fromDate(date))}
                message={`Up to ${MOST_DAYS} days, from tomorrow on.`}
              />
              <Columns isMobile gap="3" mb="0">
                <Column>
                  <TimeInput
                    {...opensOnPress}
                    label="From"
                    bind={form.field('from')}
                    hourFormat="12"
                    incrementMinutes={15}
                    editable={false}
                    mobileNative={false}
                    message="In Corrow."
                  />
                </Column>
                <Column>
                  <Numberinput
                    label="How many minutes"
                    bind={form.field('minutes')}
                    min={5}
                    max={MINUTES_MAX}
                    step={15}
                    labels={{
                      increase: '15 minutes more',
                      decrease: '15 minutes less',
                    }}
                  />
                </Column>
              </Columns>
              <ChannelField bind={form.field('channel')} />
              <DateTimeInput
                {...opensOnPress}
                label="Answers by"
                bind={form.field('by')}
                locale="en-US"
                hourFormat="12"
                incrementMinutes={15}
                format={{
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                }}
                editable={false}
                mobileNative={false}
                min={toDate(today)}
              />
            </div>
          </Column>
          <Column>
            <Title as="h2" textSize="6" mb="2">
              What the channel will see
            </Title>
            <PollCard
              about={`${person(team.me)?.first} asks which day suits.`}
              poll={{
                title: title.trim() || 'What it’s about',
                minutes: minutes ?? 60,
                days: shape(days ?? [], start),
                by: by ? fromPicker(by) : team.getTime(),
              }}
              rows={[
                { who: team.me, says: (days ?? []).map(() => 'yes') },
                ...who.map(id => ({ who: id })),
              ]}
            />
            {(days ?? []).length === 0 && (
              <Paragraph className="is-quiet" textSize="7" mt="2">
                Each day you pick becomes a column here.
              </Paragraph>
            )}
          </Column>
        </Columns>
      </Form>
    </TeamPage>
  );
}

function Answers({ poll, rows }: { poll: Poll; rows: PollRow[] }) {
  const team = useTeam();
  const { person, people } = useHumbrook();
  const { kept, people: now } = useTeamView();
  const noteRef = useRef<HTMLDivElement>(null);
  const place = team.script.channels.find(({ id }) => id === poll.channel);
  const first = (id: string) =>
    people.find(one => one.id === id)?.first ?? 'Someone';
  const said = rows.filter(({ says }) => says);
  const counts = countsOf(poll.days, rows);
  const best = bestOf(counts);
  const waiting = rows.filter(({ says }) => !says).map(({ who }) => who);
  // Only someone away needs one: the rest have it in front of them.
  const away = waiting.find(who => (BACK_AT[who] ?? 0) > team.getTime());
  /** "on a train until 3:00 PM, and talking in the call". */
  const whereIs = (who: string) =>
    [
      ...new Set([
        team.script.people.find(({ id }) => id === who)?.now,
        now.find(({ id }) => id === who)?.now,
      ]),
    ]
      .map(said => said?.replace(/^./, c => c.toLowerCase()))
      .join(', and ');
  const isNudged = away && keptBy(kept, nudgeKey(poll.id, away)) === true;
  const bestDay =
    best === undefined ? undefined : dayOf(poll.days[best], CORROW);
  const ordinal = (day: string) => {
    const date = toDate(day).getDate();
    const end = { one: 'st', two: 'nd', few: 'rd' }[
      new Intl.PluralRules('en-US', { type: 'ordinal' }).select(date) as 'one'
    ];
    return `${longDay(day).split(',')[0]} the ${date}${end ?? 'th'}`;
  };
  return (
    <TeamPage
      icon="calendar-check"
      name={poll.title}
      about={`Which day suits? ${counted(said.length)} of ${counted(rows.length).toLowerCase()} have said`}
      backTo="/app/agenda"
    >
      <div className="poll-page">
        <PollCard
          poll={poll}
          rows={rows}
          about={`You asked which day suits, at ${inCorrow(poll.at)}.`}
        >
          <Buttons mt="4" mb="0">
            {bestDay && (
              <Button
                as={Link}
                to={`/app/agenda/plan?poll=${poll.id}&day=${bestDay}`}
                size="small"
                color="primary"
              >
                <Icon name="calendar-plus" size="small" />
                <Span>Plan it for {ordinal(bestDay)}</Span>
              </Button>
            )}
            {away && !isNudged && (
              <Button
                size="small"
                onClick={() => {
                  team.keep(nudgeKey(poll.id, away), true);
                  requestAnimationFrame(() => focusIfLost(noteRef.current));
                }}
              >
                Nudge {first(away)}
              </Button>
            )}
          </Buttons>
          {waiting.length > 0 && (
            <div ref={noteRef} tabIndex={-1}>
              <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
                {isNudged
                  ? `You’ve nudged ${first(away)}, who’ll see it on a phone.`
                  : away
                    ? `${first(away)}: ${whereIs(away)}.`
                    : `Waiting for ${listed(waiting.map(first))}.`}
              </Paragraph>
            </div>
          )}
        </PollCard>
        <Paragraph className="is-quiet" textSize="7" mt="3">
          {place && <Icon name={place.icon} size="small" mr="2" />}
          It’s in{' '}
          <Link
            to={`${addressOf(poll.channel)}?message=${encodeURIComponent(`about-${poll.id}`)}`}
          >
            {place?.name}
          </Link>{' '}
          too, where everyone answers.
        </Paragraph>
      </div>
      <StatusRegion
        items={said
          .filter(({ who }) => who !== team.me)
          .map(({ who }) => ({ id: who }))}
        describe={({ id }) => `${person(id)?.first} has answered.`}
      />
    </TeamPage>
  );
}

/** Asks the team which day suits, and shows what they say. */
export function AskDays() {
  const { poll: id } = useParams();
  const found = usePoll(id ?? '');
  if (!id) return <AskForm />;
  if (found) return <Answers {...found} />;
  return (
    <TeamPage
      icon="calendar-check"
      name="Which day suits"
      about="A question to the team"
      backTo="/app/agenda"
    >
      <EmptyState
        icon={<Icon name="calendar-xmark" />}
        title="There’s no question here"
        description="It may have been from another visit."
      >
        <Button as={Link} to="/app/agenda">
          Back to the agenda
        </Button>
      </EmptyState>
    </TeamPage>
  );
}
