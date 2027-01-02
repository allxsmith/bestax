import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { Box, Button, Icon, Title } from '@allxsmith/bestax-bulma';
import type { Agent, Answer } from '../agents';
import { focusIfLost } from '../blocks/lost-focus';
import { useDay } from '../day';
import { SignalPicture } from './art';
import { placeOf } from './places';

/** What an agent is doing, and whether it has an answer. */
export const standing = ({ state, answered }: Agent) =>
  `${state} ${answered ? 'answered' : 'asking'}`;

/** Answers an agent or takes the answer back, and says so. */
export function useAnswer(agent: Agent) {
  const { day, send } = useDay();
  const [isSending, setIsSending] = useState(false);
  const { id, setup } = agent;
  const ask = async (
    change: Parameters<typeof send>[0],
    words: string
  ): Promise<boolean> => {
    setIsSending(true);
    const went = await send(change, words);
    setIsSending(false);
    return went;
  };
  return {
    isSending,
    answer: (answer: Answer) =>
      ask(
        to => to.answer(id, answer),
        `${setup.name} has your answer.${day.rules.tenMinutes ? ' You can undo it.' : ''}`
      ),
    undo: () =>
      ask(to => to.undo(id), `Taken back. ${setup.name} is as it was.`),
  };
}

/**
 * The button that was pressed can go once a change is in, so the first one
 * inside `aroundRef` takes the focus, as soon as it can be pressed. With none
 * left, `aroundRef` takes it itself, so give that a tabIndex of -1. `elseRef`
 * stands in for it when it isn't drawn. `stands` says where things stand, and a
 * new value is a change.
 */
export function useFocusAfter(
  stands: string,
  isSending: boolean,
  aroundRef: RefObject<HTMLElement | null>,
  first = 'button',
  elseRef?: RefObject<HTMLElement | null>
) {
  const wasRef = useRef(stands);
  useEffect(() => {
    if (isSending || wasRef.current === stands) return;
    wasRef.current = stands;
    const around = aroundRef.current ?? elseRef?.current;
    focusIfLost(around?.querySelector<HTMLElement>(first) ?? around);
  }, [stands, isSending, aroundRef, first, elseRef]);
}

/** An agent that needs you, with a yes and a no, and your answer once it has one. */
export function NeedCard({ agent }: { agent: Agent }) {
  const { day } = useDay();
  const { answer, undo, isSending } = useAnswer(agent);
  const cardRef = useRef<HTMLDivElement>(null);
  const { answered } = agent;
  const question = agent.question ?? answered?.question;

  useFocusAfter(standing(agent), isSending, cardRef);

  if (!question) return null;
  const isStuck = agent.state === 'stuck';
  return (
    <Box className="need slab">
      <div ref={cardRef} tabIndex={-1} className="need-inside">
        <div className="need-head">
          <SignalPicture
            size={44}
            tone={isStuck ? 'hold' : 'stop'}
            isClear={Boolean(answered)}
          />
          <p>
            <strong>{agent.setup.name}</strong>
            <span
              className={`need-state is-${answered ? 'clear' : agent.state}`}
            >
              {answered
                ? agent.state === 'stopped'
                  ? 'Stopped'
                  : 'On its way'
                : `${isStuck ? 'Stuck' : 'Waiting'} ${day.now - agent.at} min`}
            </span>
          </p>
        </div>
        <Title as="h2" className="head-5">
          {question.ask}
        </Title>
        <p className="is-quiet">{answered ? answered.words : question.why}</p>
        <div className="need-foot">
          {answered ? (
            day.rules.tenMinutes ? (
              <>
                <Button onClick={() => void undo()} isDisabled={isSending}>
                  <Icon name="rotate-left" />
                  <span>Undo</span>
                </Button>
                <span className="is-quiet need-note">For 10 minutes</span>
              </>
            ) : null
          ) : (
            <>
              <Button
                color="primary"
                isDisabled={isSending}
                onClick={() => void answer({ say: 'yes' })}
              >
                {question.yes.short}
              </Button>
              <Button
                isDisabled={isSending}
                onClick={() => void answer({ say: 'no' })}
              >
                {question.no.short}
              </Button>
              <Link
                className="need-more"
                to={placeOf(agent)}
                aria-label={`${isStuck ? 'See run' : 'See more'} of ${agent.setup.name}`}
              >
                {isStuck ? 'See run' : 'See more'}
              </Link>
            </>
          )}
        </div>
      </div>
    </Box>
  );
}
