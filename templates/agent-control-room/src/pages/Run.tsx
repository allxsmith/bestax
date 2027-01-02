import { useRef, useState, type RefObject } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  Icon,
  Loader,
  Radio,
  Radios,
  TextArea,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Agent, Answer, Run, Step } from '../agents';
import { Plate, SignalPicture } from '../composites/art';
import { standing, useAnswer, useFocusAfter } from '../composites/NeedCard';
import { PageHead, Panel } from '../composites/Panel';
import { StateTag } from '../composites/StateTag';
import { useDay, useRun } from '../day';
import { useIsDesktop, usePicked, useTitle } from '../hooks';
import { clock, clockAm, many, money, moneyShort } from '../write';
import { NotFound } from './NotFound';

const TOOL_ICON: Record<string, string> = {
  Requests: 'inbox',
  Code: 'file-code',
  Tests: 'flask',
  Mail: 'envelope',
  'Mail list': 'envelope',
  'Shop orders': 'box',
  Payments: 'credit-card',
  Courier: 'truck',
  'Planting calendar': 'calendar',
};

/** What a step's tool gave back. */
const Output = ({ step }: { step: Step }) =>
  step.output.isCode ? (
    <pre className="output" tabIndex={0} aria-label={step.output.title}>
      {step.output.lines.map(({ text, tone }, index) => (
        <span key={index} className={tone ? `is-${tone}` : undefined}>
          {text}
          {'\n'}
        </span>
      ))}
    </pre>
  ) : (
    <ul className="output-lines">
      {step.output.lines.map(({ text }) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );

/** What the run comes to now, after its last step. */
const ENDING: Record<Agent['state'], { icon: string; text: string }> = {
  waiting: { icon: 'hand', text: 'Stopped and asked you' },
  stuck: { icon: 'triangle-exclamation', text: 'Stopped and asked you' },
  working: { icon: 'play', text: 'On it now' },
  done: { icon: 'flag-checkered', text: 'Done' },
  later: { icon: 'clock', text: 'Starts later' },
  paused: { icon: 'pause', text: 'Paused by you' },
  stopped: { icon: 'stop', text: 'Stopped by you' },
  off: { icon: 'clock', text: 'Not running today' },
};

function Steps({
  run,
  agent,
  picked,
  onPick,
}: {
  run: Run;
  agent: Agent;
  picked: number;
  onPick: (step: number) => void;
}) {
  const isDesktop = useIsDesktop();
  const ending = ENDING[agent.state];
  return (
    <ol className="steps-list">
      {run.steps.map((step, index) => {
        const isPicked = index === picked;
        return (
          <li key={step.from} className={step.failed ? 'is-failed' : ''}>
            <span className="step-dot">
              <Icon name={step.failed ? 'xmark' : 'check'} size="small" />
            </span>
            <div className="step-body">
              <button
                type="button"
                className="step"
                aria-pressed={isDesktop ? isPicked : undefined}
                aria-expanded={isDesktop ? undefined : isPicked}
                onClick={() => onPick(index)}
              >
                <span className="step-row">
                  <strong>{step.what}</strong>
                  <span className="figure is-quiet is-small">
                    {step.to - step.from} min
                  </span>
                </span>
                <span className="step-row is-quiet">
                  <span>
                    <Icon
                      name={TOOL_ICON[step.tool] ?? 'screwdriver-wrench'}
                      size="small"
                    />
                    <span className="is-sr-only">{step.tool}: </span>
                    {step.note}
                  </span>
                  <span className="figure is-small">{money(step.cost)}</span>
                </span>
              </button>
              {isPicked && !isDesktop ? (
                <div className="step-output">
                  <p className="is-quiet is-small">{step.output.title}</p>
                  <Output step={step} />
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
      <li className={`is-end is-${agent.state}`}>
        <span className="step-dot">
          <Icon name={ending.icon} size="small" />
        </span>
        <p className="step">
          <strong>{ending.text}</strong>
          <span className="is-quiet">
            {agent.state === 'stuck'
              ? 'Its rule: three tries at the same thing'
              : (agent.question?.short ?? agent.on)}
          </span>
        </p>
      </li>
    </ol>
  );
}

/** The ways on for an agent that's stuck, and what you told it. */
function WhatNext({
  agent,
  elseRef,
}: {
  agent: Agent;
  /** What takes the focus when there's nothing to show here. */
  elseRef: RefObject<HTMLElement | null>;
}) {
  const { day } = useDay();
  const { answer, undo, isSending } = useAnswer(agent);
  const ways = (agent.question ?? agent.answered?.question)?.ways ?? [];
  const [say, setSay] = useState<Answer['say']>(ways[0]?.say ?? 'yes');
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState('');
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { answered } = agent;
  useFocusAfter(
    standing(agent),
    isSending,
    panelRef,
    'button, input:checked',
    elseRef
  );

  if (answered)
    return (
      <div ref={panelRef} tabIndex={-1}>
        <Box className="slab told">
          <SignalPicture size={72} isClear={agent.state !== 'stopped'} />
          <div>
            <Title as="h2" className="head-4">
              {agent.state === 'stopped' ? 'It has stopped' : 'It’s on its way'}
            </Title>
            <p className="is-quiet">{answered.words}</p>
            {day.rules.tenMinutes ? (
              <Button isDisabled={isSending} onClick={() => void undo()}>
                <Icon name="rotate-left" />
                <span>Undo</span>
              </Button>
            ) : null}
          </div>
        </Box>
      </div>
    );
  if (!ways.length || agent.state === 'paused') return null;
  return (
    <div ref={panelRef}>
      <Panel title="What should it do?">
        <form
          noValidate
          onSubmit={event => {
            event.preventDefault();
            if (say === 'tell' && !note.trim()) {
              setProblem('Write what it should know first');
              noteRef.current?.focus();
              return;
            }
            void answer({
              say,
              ...(say === 'tell' ? { note: note.trim() } : {}),
            });
          }}
        >
          <Radios
            className="ways"
            aria-label="What should it do?"
            value={say}
            onChange={value => setSay(value as Answer['say'])}
          >
            {ways.map(way => (
              <Radio key={way.say} value={way.say}>
                <span className="way">
                  <strong>{way.title}</strong>
                  <span className="is-quiet">{way.about}</span>
                </span>
              </Radio>
            ))}
          </Radios>
          {say === 'tell' ? (
            <TextArea
              ref={noteRef}
              label="Your note"
              rows={3}
              value={note}
              color={problem ? 'danger' : undefined}
              message={problem || undefined}
              messageColor={problem ? 'danger' : undefined}
              onChange={event => {
                setNote(event.target.value);
                setProblem('');
              }}
            />
          ) : null}
          <Button
            type="submit"
            color="primary"
            size="large"
            isFullwidth
            isDisabled={isSending}
          >
            {ways.find(way => way.say === say)?.button}
          </Button>
        </form>
      </Panel>
    </div>
  );
}

const Thinks = ({ text }: { text: string }) => (
  <p className="thinks">
    <strong>What it thinks:</strong> <span className="is-quiet">{text}</span>
  </p>
);

function RunOf({ agent, run }: { agent: Agent; run: Run }) {
  const { send } = useDay();
  const isDesktop = useIsDesktop();
  const [params, pick] = usePicked();
  const { steps } = run;
  const typed = Number(params.get('step'));
  const picked =
    Number.isInteger(typed) && typed >= 1 && typed <= steps.length
      ? typed - 1
      : steps.length - 1;
  const onPick = (index: number) => pick({ step: String(index + 1) });
  const first = steps[0]!;
  const last = steps.at(-1)!;
  const step = steps[picked]!;
  const { id, setup, state, color } = agent;
  const isStuck = state === 'stuck';
  const stopRef = useRef<HTMLButtonElement>(null);
  const title = agent.answered ? `${setup.name}’s run today` : run.title;
  useTitle(`${setup.name}: ${title}`);
  // Its train's color, lifted on a dark page so the bars stand out.
  const fine = `color-mix(in srgb, ${color}, #fff var(--clackbox-lift))`;
  const howSet = (
    <Panel title="How it’s set up">
      <p className="is-quiet">{setup.brief}</p>
      <p className="panel-link">
        <Link to={`/agents/${id}`}>Change what {setup.name} may do</Link>
      </p>
    </Panel>
  );
  return (
    <>
      <Link to="/" className="back">
        <Icon name="arrow-left" size="small" />
        The line
      </Link>
      <PageHead
        over={`${setup.name}, started ${clockAm(first.from)}`}
        title={title}
        lead={run.lead}
        picture={
          isStuck || state === 'waiting' ? (
            <SignalPicture size={104} tone={isStuck ? 'hold' : 'stop'} />
          ) : (
            <Plate agent={agent} size={72} />
          )
        }
      >
        {state === 'waiting' ? (
          <Button as={Link} to={`/waiting/${id}`} color="primary" size="large">
            Answer it
          </Button>
        ) : null}
        {isStuck || state === 'working' ? (
          <Button
            ref={stopRef}
            size="large"
            onClick={() =>
              void send(to => to.stop(id), `${setup.name} has stopped.`)
            }
          >
            <Icon name="stop" />
            <span>Stop it</span>
          </Button>
        ) : null}
        {isStuck || state === 'stopped' ? (
          <Button
            color="primary"
            size="large"
            onClick={() =>
              void send(to => to.retry(id), `${setup.name} is trying again.`)
            }
          >
            <Icon name="rotate-right" />
            <span>Try again</span>
          </Button>
        ) : null}
      </PageHead>
      <Box className="slab strip">
        <div className="strip-head">
          <Title as="h2" className="head-5">
            {many(last.to - first.from, 'minute')}, {many(steps.length, 'step')}
            , {money(agent.cost)} of its {moneyShort(setup.limit)} a day
          </Title>
          <StateTag agent={agent} />
        </div>
        {/* A quicker way to a step with a pointer. The list has them all. */}
        <div className="strip-bars" aria-hidden="true">
          {steps.map((each, index) => (
            <button
              key={each.from}
              type="button"
              tabIndex={-1}
              className={index === picked ? 'is-picked' : undefined}
              style={{
                flexGrow: each.to - each.from,
                background: each.failed ? 'var(--clackbox-stop)' : fine,
              }}
              onClick={() => onPick(index)}
            />
          ))}
        </div>
        <div className="strip-foot is-quiet is-small">
          <span>{clock(first.from)}</span>
          {steps.some(({ failed }) => failed) ? (
            <span className="strip-key">
              <span>
                <i style={{ background: fine }} />
                Went fine
              </span>
              <span>
                <i style={{ background: 'var(--clackbox-stop)' }} />
                Failed
              </span>
            </span>
          ) : null}
          <span>{clock(last.to)}</span>
        </div>
      </Box>
      <div className="split is-run">
        <div className="stacked">
          <Panel title="Step by step">
            <Steps run={run} agent={agent} picked={picked} onPick={onPick} />
          </Panel>
          {isDesktop ? howSet : null}
        </div>
        <div className="stacked">
          {isDesktop ? (
            <Panel
              title={step.output.title}
              end={
                <span className="is-quiet is-small">
                  {clock(step.from)}, step {picked + 1}
                </span>
              }
            >
              <Output step={step} />
              {run.thinks ? <Thinks text={run.thinks} /> : null}
            </Panel>
          ) : null}
          {run.thinks && !isDesktop ? (
            <Panel>
              <Thinks text={run.thinks} />
            </Panel>
          ) : null}
          <WhatNext agent={agent} elseRef={stopRef} />
          {state === 'waiting' && agent.question ? (
            <Panel title={agent.question.ask}>
              <p className="is-quiet">{agent.question.why}</p>
              <Button
                as={Link}
                to={`/waiting/${id}`}
                color="primary"
                size="large"
                isFullwidth
                mt="4"
              >
                See it and answer
              </Button>
            </Panel>
          ) : null}
          {isDesktop ? null : howSet}
        </div>
      </div>
    </>
  );
}

export function RunPage() {
  const { id = '' } = useParams();
  const { day } = useDay();
  const agent = day.agents.find(each => each.id === id);
  const {
    value: run,
    failed,
    again,
  } = useRun(id, agent ? `${agent.steps} ${agent.state}` : '');
  if (!agent)
    return (
      <NotFound
        title="No agent by that name"
        about="It may have been taken off the line."
        to="/agents"
        way="See your agents"
      />
    );
  if (failed)
    return (
      <div className="nothing">
        <Title as="h1" className="head-3">
          This run can’t be shown
        </Title>
        <Button color="primary" onClick={again}>
          Try again
        </Button>
      </div>
    );
  if (run === undefined)
    return <Loader aria-label={`Finding ${agent.setup.name}’s run`} />;
  if (run === null)
    return (
      <NotFound
        title={`${agent.setup.name} hasn’t run today`}
        about={`${agent.on}. Its steps show up here once it sets off.`}
        to={`/agents/${id}`}
        way="See how it’s set up"
      />
    );
  if (!run.steps.length)
    return (
      <NotFound
        title={`${agent.setup.name} has just set off`}
        about="Its first step shows up here once it’s done."
        to="/"
        way="Back to the line"
      />
    );
  return <RunOf key={id} agent={agent} run={run} />;
}
