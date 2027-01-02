import { useEffect, useId, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  EmptyState,
  Icon,
  Input,
  Title,
} from '@allxsmith/bestax-bulma';
import type { Agent, Question } from '../agents';
import { SignalPicture, type Tone } from '../composites/art';
import { Evidence } from '../composites/Evidence';
import { standing, useAnswer, useFocusAfter } from '../composites/NeedCard';
import { useDay } from '../day';
import { useIsDesktop, useTitle } from '../hooks';
import { aheadOf, askedToday, isHalted, needsYou } from '../reading';
import { clock, clockAm, money, readMoney } from '../write';
import { NotFound } from './NotFound';

const toneOf = ({ state }: Agent): Tone =>
  state === 'stuck' ? 'hold' : state === 'working' ? 'next' : 'stop';

/** The questions to pick from. */
function Questions({ agents, picked }: { agents: Agent[]; picked?: string }) {
  const { day } = useDay();
  return (
    <ul className="questions">
      {agents.map(agent => {
        const { id, setup, state, answered } = agent;
        const question = (agent.question ?? answered?.question)!;
        return (
          <li key={id}>
            <Link
              to={`/waiting/${id}`}
              aria-current={id === picked ? 'page' : undefined}
              className={state === 'working' && !answered ? 'is-ahead' : ''}
            >
              <SignalPicture
                size={42}
                tone={answered ? 'stop' : toneOf(agent)}
                isClear={Boolean(answered)}
              />
              <span className="question-words">
                <strong>{setup.name}</strong>
                <span className="is-quiet">{question.short}</span>
              </span>
              <span className="figure question-time">
                {answered
                  ? 'Answered'
                  : isHalted(agent)
                    ? `${day.now - agent.at} min`
                    : clock(question.at)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Less than what was asked for, which is the one field here. */
function AnotherAmount({
  most,
  isSending,
  onAllow,
  onClose,
}: {
  most: number;
  isSending: boolean;
  onAllow: (cents: number) => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState('');
  const [problem, setProblem] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => inputRef.current?.focus(), []);
  return (
    <form
      className="another"
      noValidate
      onSubmit={event => {
        event.preventDefault();
        const cents = readMoney(typed);
        if (cents && cents <= most) {
          onAllow(cents);
          return;
        }
        setProblem(
          cents && cents > most
            ? `They paid ${money(most)}, so it can’t be more than that`
            : 'Type an amount in dollars, like 40 or 40.50'
        );
        inputRef.current?.focus();
      }}
    >
      <Input
        ref={inputRef}
        id={id}
        label="Amount to refund"
        inputMode="decimal"
        autoComplete="off"
        placeholder={money(most)}
        value={typed}
        color={problem ? 'danger' : undefined}
        aria-invalid={problem ? true : undefined}
        message={problem || `Up to ${money(most)}`}
        messageColor={problem ? 'danger' : undefined}
        onChange={event => {
          setTyped(event.target.value);
          setProblem('');
        }}
      />
      <Button type="submit" color="primary" size="large" isDisabled={isSending}>
        Refund this much
      </Button>
      <Button type="button" size="large" onClick={onClose}>
        Cancel
      </Button>
    </form>
  );
}

/** One question with what there is to go by, and your answer. */
function Asked({ agent, question }: { agent: Agent; question: Question }) {
  const { day, send } = useDay();
  const { answer, undo, isSending } = useAnswer(agent);
  const { answered, setup, state } = agent;
  const [draft, setDraft] = useState<string>();
  const [isLess, setIsLess] = useState(false);
  const footRef = useRef<HTMLDivElement>(null);
  const most = question.amount ?? 0;
  const amount = answered?.answer.cents ?? most;
  const fill = (text: string) => text.replaceAll('{amount}', money(amount));
  const next = needsYou(day).find(({ id }) => id !== agent.id);

  const isPaused = state === 'paused';
  const isAnswered = Boolean(answered);
  const [wasAnswered, setWasAnswered] = useState(isAnswered);
  if (wasAnswered !== isAnswered) {
    setWasAnswered(isAnswered);
    setIsLess(false);
  }
  useFocusAfter(standing(agent), isSending, footRef);

  const say = (cents?: number) =>
    void answer({
      say: 'yes',
      ...(cents ? { cents } : {}),
      // The letter names the money that goes, and a blank one sends its own words.
      ...(draft?.trim()
        ? { draft: draft.replaceAll('{amount}', money(cents ?? most)) }
        : {}),
    });
  const shown = (side: Question['left']) =>
    side.map(each => (
      <Evidence
        key={each.title}
        shown={each}
        amount={amount}
        draft={answered ? answered.answer.draft : draft && fill(draft)}
        onDraft={
          answered || isPaused
            ? undefined
            : text => setDraft(text.replaceAll(money(most), '{amount}'))
        }
      />
    ));
  const when = answered
    ? `answered ${clockAm(answered.at)}`
    : isPaused
      ? 'paused'
      : isHalted(agent)
        ? `stopped ${clockAm(agent.at)}`
        : `expects to ask about ${clockAm(question.at)}`;
  return (
    <Box className="asked">
      <div className="asked-head">
        <SignalPicture
          size={128}
          tone={answered ? 'stop' : toneOf(agent)}
          isClear={Boolean(answered)}
        />
        <div>
          <p className="page-over">
            {setup.name}, {when}
          </p>
          <Title as="h2" className="head-2">
            {question.ask}
          </Title>
          <p className="page-lead">{question.lead}</p>
        </div>
      </div>
      <div className="asked-body">
        <div>{shown(question.left)}</div>
        <div>{shown(question.right)}</div>
      </div>
      <div
        ref={footRef}
        tabIndex={-1}
        className={`asked-foot${answered ? ' is-clear' : ''}`}
      >
        {answered ? (
          <>
            <p className="asked-answer">
              <strong>
                {state === 'stopped' ? 'Stopped.' : 'It has your answer.'}
              </strong>{' '}
              {answered.words}
            </p>
            {day.rules.tenMinutes ? (
              <Button
                size="large"
                isDisabled={isSending}
                onClick={() => void undo()}
              >
                <Icon name="rotate-left" />
                <span>Undo</span>
              </Button>
            ) : null}
            {next ? (
              <Button
                as={Link}
                to={`/waiting/${next.id}`}
                color="primary"
                size="large"
              >
                Next: {next.setup.name}
              </Button>
            ) : (
              <Button as={Link} to="/" color="primary" size="large">
                Back to the line
              </Button>
            )}
          </>
        ) : isPaused ? (
          <>
            <Button
              color="primary"
              size="large"
              className="is-first"
              onClick={() =>
                void send(
                  to => to.pause(agent.id, false),
                  `${setup.name} runs again.`
                )
              }
            >
              Let it run again
            </Button>
            <span className="is-quiet is-small asked-note">
              You paused it, so its question waits
            </span>
          </>
        ) : isLess ? (
          <AnotherAmount
            most={most}
            isSending={isSending}
            onAllow={say}
            onClose={() => {
              setIsLess(false);
              requestAnimationFrame(() =>
                footRef.current
                  ?.querySelector<HTMLElement>('[data-another]')
                  ?.focus()
              );
            }}
          />
        ) : (
          <>
            <Button
              color="primary"
              size="large"
              className="is-first"
              isDisabled={isSending}
              onClick={() => say()}
            >
              {fill(question.yes.full)}
            </Button>
            <Button
              size="large"
              isDisabled={isSending}
              onClick={() => void answer({ say: 'no' })}
            >
              {question.no.full}
            </Button>
            {most ? (
              <Button size="large" data-another onClick={() => setIsLess(true)}>
                Another amount
              </Button>
            ) : null}
            {state === 'stuck' ? (
              <Button as={Link} to={`/runs/${agent.id}`} size="large">
                See its run
              </Button>
            ) : null}
            <span className="is-quiet is-small asked-note">
              {day.rules.tenMinutes
                ? 'You can undo it for 10 minutes'
                : 'It goes as soon as you say'}
            </span>
          </>
        )}
      </div>
    </Box>
  );
}

export function Waiting() {
  const { id } = useParams();
  const { day } = useDay();
  const isDesktop = useIsDesktop();
  const now = askedToday(day);
  const ahead = day.agents.filter(
    ({ state, question, answered }) =>
      state !== 'paused' &&
      ((state === 'working' && question) ||
        (answered?.question && answered.question.at > day.now))
  );
  ahead.sort(
    (a, b) =>
      (a.question ?? a.answered!.question!).at -
      (b.question ?? b.answered!.question!).at
  );
  const agent = id
    ? day.agents.find(each => each.id === id)
    : (needsYou(day)[0] ?? now[0] ?? aheadOf(day)[0]);
  const question = agent?.question ?? agent?.answered?.question;
  useTitle(question && id ? question.ask : 'Waiting for you');

  if (id && !agent)
    return (
      <NotFound
        title="No agent by that name"
        about="It may have been taken off the line."
        to="/waiting"
        way="See what’s waiting"
      />
    );
  return (
    <div className="waiting">
      <div className="waiting-list">
        <Title as="h1" className="head-3">
          Waiting for you
        </Title>
        {now.length ? (
          <Questions agents={now} picked={agent?.id} />
        ) : (
          <p className="is-quiet">Nobody is waiting.</p>
        )}
        {ahead.length && (isDesktop || !now.length || !question) ? (
          <>
            <Title as="h2" className="head-5">
              Coming up
            </Title>
            <p className="is-quiet">
              Answer one early and its agent won’t have to stop.
            </p>
            <Questions agents={ahead} picked={agent?.id} />
          </>
        ) : null}
      </div>
      {agent && question ? (
        <Asked key={agent.id} agent={agent} question={question} />
      ) : (
        <Box className="asked">
          <EmptyState>
            <SignalPicture size={96} isClear />
            <EmptyState.Title as="h2">
              {agent
                ? `${agent.setup.name} has nothing to ask`
                : 'Nobody needs an answer'}
            </EmptyState.Title>
            <EmptyState.Description>
              An agent that stops to ask shows up here.
            </EmptyState.Description>
            <EmptyState.Actions>
              <Button as={Link} to="/" color="primary">
                Back to the line
              </Button>
            </EmptyState.Actions>
          </EmptyState>
        </Box>
      )}
      {!isDesktop && now.length && question && ahead.length ? (
        <div className="waiting-list">
          <Title as="h2" className="head-5">
            Coming up
          </Title>
          <p className="is-quiet">
            Answer one early and its agent won’t have to stop.
          </p>
          <Questions agents={ahead} picked={agent?.id} />
        </div>
      ) : null}
    </div>
  );
}
