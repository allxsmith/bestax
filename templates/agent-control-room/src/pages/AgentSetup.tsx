import { useRef, useState } from 'react';
import { useWatch } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router';
import { z } from 'zod';
import {
  Button,
  Checkbox,
  Checkboxes,
  Icon,
  Input,
  Modal,
  Switch,
  TextArea,
  TimeInput,
} from '@allxsmith/bestax-bulma';
import { Form, FormField, FormSubmit, useForm } from '@allxsmith/bestax-forms';
import type { Agent, Lever, Setup, Weekday } from '../agents';
import { EmptyFrame, LeverFrame } from '../composites/Lever';
import { PageHead, Panel } from '../composites/Panel';
import { useDay, useHistory } from '../day';
import { useTitle } from '../hooks';
import { tryOut } from '../reading';
import { clockAm, many, money, readMoney, shortDay, WEEK } from '../write';
import { NotFound } from './NotFound';

const isMoney = (text: string) => readMoney(text) !== null;
const isOver = (least: number) => (text: string) =>
  (readMoney(text) ?? least) >= least;

/**
 * Only the time of day counts, since the control puts today's date on a time
 * that's typed into an empty field.
 */
const isAfter = (stops: Date | null, starts: Date | null) =>
  !starts || !stops || toMinutes(stops)! > toMinutes(starts)!;

const schema = z
  .object({
    name: z.string().trim().min(1, 'Give it a name').max(24, 'Keep it short'),
    job: z.string().trim().min(1, 'Say in a line what it’s for'),
    brief: z
      .string()
      .trim()
      .min(20, 'Tell it a little more, or it will keep asking'),
    tools: z.array(z.string()).min(1, 'It needs to open something'),
    levers: z.array(z.custom<Lever>()),
    days: z.array(z.string()).min(1, 'Pick at least one day'),
    starts: z.date().nullable(),
    stops: z.date().nullable(),
    limit: z
      .string()
      .refine(isMoney, 'Type an amount in dollars, like 4 or 4.50')
      .refine(isOver(50), 'Less than $0.50 won’t finish a run'),
    spend: z.string().refine(isMoney, 'Type an amount in dollars, like 300'),
    asksAfterThree: z.boolean(),
    handsOver: z.boolean(),
  })
  .refine(({ starts, stops }) => isAfter(stops, starts), {
    path: ['stops'],
    message: 'It has to stop after it starts',
  });

type Values = z.output<typeof schema>;

/** A time of day as the control has it, and back. */
const toDate = (minutes: number | null) =>
  minutes === null ? null : new Date(2027, 2, 9, 0, minutes);
const toMinutes = (date: Date | null) =>
  date && date.getHours() * 60 + date.getMinutes();

const valuesOf = (setup: Setup): Values => ({
  name: setup.name,
  job: setup.job,
  brief: setup.brief,
  tools: setup.tools,
  levers: setup.levers,
  days: setup.days,
  starts: toDate(setup.starts),
  stops: toDate(setup.stops),
  limit: money(setup.limit),
  spend: money(setup.spend?.cents ?? 0),
  asksAfterThree: setup.asksAfterThree,
  handsOver: setup.handsOver,
});

const setupOf = (values: Values, was: Setup): Setup => ({
  name: values.name,
  job: values.job,
  brief: values.brief,
  tools: values.tools,
  levers: values.levers,
  days: WEEK.filter(day => values.days.includes(day)),
  starts: toMinutes(values.starts),
  stops: toMinutes(values.stops),
  limit: readMoney(values.limit)!,
  ...(was.spend
    ? { spend: { ...was.spend, cents: readMoney(values.spend)! } }
    : {}),
  asksAfterThree: values.asksAfterThree,
  handsOver: values.handsOver,
});

const EMPTY: Setup = {
  name: '',
  job: '',
  brief: '',
  tools: [],
  levers: [],
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] satisfies Weekday[],
  starts: 9 * 60,
  stops: null,
  limit: 200,
  asksAfterThree: true,
  handsOver: true,
};

/** What the levers as they stand would have meant last week. */
function TryOut({ agent, levers }: { agent: Agent; levers: Lever[] }) {
  const { value: history } = useHistory();
  const [isOpen, setIsOpen] = useState(false);
  if (!history?.runs.some(({ agentId }) => agentId === agent.id)) return null;
  const { stops, asks, others, best } = tryOut(agent.id, levers, history);
  return (
    <div className="try-out">
      <p>
        <strong>Try it on last week.</strong>{' '}
        {stops
          ? `With these levers it would have stopped for you ${many(stops, 'time')}.`
          : 'With these levers it wouldn’t have stopped for you at all.'}
        {best
          ? ` Pull number ${best.number} and it’s ${many(best.left, 'time')}.`
          : ''}
      </p>
      {stops ? (
        <Button type="button" onClick={() => setIsOpen(true)}>
          See the {stops.toLocaleString('en-US')}
        </Button>
      ) : null}
      <Modal
        active={isOpen}
        onClose={() => setIsOpen(false)}
        modalCardTitle={`${many(stops, 'stop')} last week`}
        portal
      >
        <ul className="stops">
          {asks.map(({ id, date, at, what, said }) => (
            <li key={id}>
              <span className="is-quiet figure">
                {shortDay(date)}, {clockAm(at)}
              </span>
              <strong>{what}</strong>
              <span className="is-quiet">You said {said}</span>
            </li>
          ))}
          {others.map(({ name, times }) => (
            <li key={name}>
              <span className="is-quiet">All week</span>
              <strong>{name}</strong>
              <span className="is-quiet">{many(times, 'time')}</span>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}

function SetupForm({ agent }: { agent?: Agent }) {
  const { day, send } = useDay();
  const navigate = useNavigate();
  const was = agent?.setup ?? EMPTY;
  const form = useForm({ schema, defaultValues: valuesOf(was) });
  const [levers, tools] = useWatch({
    control: form.control,
    name: ['levers', 'tools'],
  });
  // Every lever it has had here, so a tool put back brings its own as they were.
  const knownRef = useRef(new Map<string, Lever>());
  const [isSaved, setIsSaved] = useState(false);
  const name = agent?.setup.name;

  const names = [
    ...new Set([...day.tools.map(tool => tool.name), ...was.tools]),
  ].sort(
    (a, b) => Number(was.tools.includes(b)) - Number(was.tools.includes(a))
  );

  const setTools = (next: string[]) => {
    const known = knownRef.current;
    for (const lever of form.getValues('levers')) known.set(lever.id, lever);
    const all = names.flatMap(tool => {
      const own = [...known.values()].filter(lever => lever.tool === tool);
      const mine = was.levers.filter(
        lever => lever.tool === tool && !known.has(lever.id)
      );
      const found = [...own, ...mine];
      return found.length
        ? found
        : (day.tools.find(each => each.name === tool)?.levers ?? []);
    });
    const kept = form
      .getValues('levers')
      .filter(({ tool }) => !tool || next.includes(tool));
    const ids = new Set(kept.map(({ id }) => id));
    form.setValue(
      'levers',
      [
        ...kept,
        ...all.filter(({ id, tool }) => next.includes(tool!) && !ids.has(id)),
      ],
      { shouldDirty: true }
    );
  };

  const save = async (values: Values) => {
    let id = agent?.id ?? null;
    const went = await send(
      async to => {
        id = await to.save(id, setupOf(values, was));
      },
      agent
        ? `Saved. ${values.name} works to this from now on.`
        : `${values.name} was added.`
    );
    if (!went) return;
    if (agent) {
      form.reset(values);
      setIsSaved(true);
    } else void navigate('/agents');
  };
  const { isDirty, isSubmitting } = form.formState;
  const saveText = agent ? 'Save' : 'Add it';
  const isPaused = agent?.state === 'paused';

  return (
    <Form form={form} onSubmit={save}>
      <Link to="/agents" className="back">
        <Icon name="arrow-left" size="small" />
        Agents
      </Link>
      <PageHead
        title={name ?? 'A new agent'}
        lead="Pull a lever and it does that alone. Leave it up and it stops to ask you. Lock it and it can’t."
      >
        {agent ? (
          <Button
            type="button"
            size="large"
            onClick={() =>
              void send(
                to => to.pause(agent.id, !isPaused),
                isPaused ? `${name} runs again.` : `${name} is paused.`
              )
            }
          >
            {isPaused ? 'Let it run' : 'Pause it'}
          </Button>
        ) : null}
        <FormSubmit color="primary" size="large" isLoading={isSubmitting}>
          {saveText}
        </FormSubmit>
      </PageHead>
      {agent?.newRuns || (!agent && day.rules.newAgentsAsk) ? (
        <p className="note">
          <Icon name="circle-info" size="small" />
          <span>
            For its first {agent?.newRuns ?? 20} runs it asks about everything,
            whatever its levers say. That’s{' '}
            <Link to="/house-rules">a house rule</Link>.
          </span>
        </p>
      ) : null}
      {levers.length ? (
        <FormField
          name="levers"
          control={form.control}
          render={({ field: { value, onChange } }) => (
            <LeverFrame levers={value ?? []} onChange={onChange} />
          )}
        />
      ) : (
        <EmptyFrame>
          Pick what it can open, and a lever turns up here for each thing it
          might do.
        </EmptyFrame>
      )}
      {agent ? <TryOut agent={agent} levers={levers} /> : null}
      <div className="split is-even">
        <Panel title="Its job">
          <Input bind={form.field('name')} label="Name" autoComplete="off" />
          <Input
            bind={form.field('job')}
            label="What it’s for, in a line"
            autoComplete="off"
          />
          <TextArea
            bind={form.field('brief')}
            label="What it should do"
            rows={5}
          />
          <FormField
            name="tools"
            control={form.control}
            render={({ field: { value, onChange, onBlur, message } }) => (
              <Checkboxes
                as="fieldset"
                className="chips"
                label="What it can open"
                value={value ?? []}
                onBlur={onBlur}
                message={message}
                messageColor={message ? 'danger' : undefined}
                onChange={next => {
                  onChange(next);
                  setTools(next);
                }}
              >
                {names.map(tool => (
                  <Checkbox key={tool} value={tool}>
                    {tool}
                  </Checkbox>
                ))}
              </Checkboxes>
            )}
          />
        </Panel>
        <Panel title="When and how much">
          <Checkboxes
            as="fieldset"
            className="chips is-week"
            bind={form.field('days')}
            label="Days"
          >
            {WEEK.map(each => (
              <Checkbox key={each} value={each}>
                {each}
              </Checkbox>
            ))}
          </Checkboxes>
          <div className="pair">
            <TimeInput
              bind={form.field('starts')}
              label="Starts"
              hourFormat="12"
              iconLeftName=""
              message="Empty: when it’s asked"
            />
            <TimeInput
              bind={form.field('stops')}
              label="Stops by"
              hourFormat="12"
              iconLeftName=""
              message="Empty: when it’s done"
            />
            <Input
              bind={form.field('limit')}
              label="Most it can cost a day"
              inputMode="decimal"
              autoComplete="off"
            />
            {was.spend ? (
              <Input
                bind={form.field('spend')}
                label={was.spend.label}
                inputMode="decimal"
                autoComplete="off"
              />
            ) : null}
          </div>
          <div className="switches">
            <div className="rule">
              <Switch
                bind={form.field('asksAfterThree')}
                color="primary"
                message="It stops if the same step fails three times"
              >
                Ask after three tries
              </Switch>
            </div>
            <div className="rule">
              <Switch
                bind={form.field('handsOver')}
                color="primary"
                message={`After 2 hours it asks ${day.standby[0]?.name ?? 'the next person'}`}
              >
                If I don’t answer
              </Switch>
            </div>
          </div>
        </Panel>
      </div>
      <div className="save-row">
        <p className="is-quiet">
          {isDirty
            ? 'You have changes to save.'
            : isSaved
              ? 'Saved.'
              : tools.length
                ? `${many(tools.length, 'tool')} and ${many(levers.length, 'lever')}.`
                : 'Nothing picked yet.'}
        </p>
        <FormSubmit color="primary" size="large" isLoading={isSubmitting}>
          {agent ? `Save ${name}` : 'Add this agent'}
        </FormSubmit>
      </div>
    </Form>
  );
}

export function NewAgent() {
  useTitle('A new agent');
  return <SetupForm />;
}

export function AgentSetup() {
  const { id } = useParams();
  const { day } = useDay();
  const agent = day.agents.find(each => each.id === id);
  useTitle(agent?.setup.name ?? 'No agent by that name');
  if (!agent)
    return (
      <NotFound
        title="No agent by that name"
        about="It may have been taken off the line."
        to="/agents"
        way="See your agents"
      />
    );
  return <SetupForm key={id} agent={agent} />;
}
