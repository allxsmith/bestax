// What a host has beside the stage: the hands that are up, and who is on it.
import { useRef, useState, type RefObject } from 'react';
import {
  Box,
  Button,
  Buttons,
  Dialog,
  Flex,
  Icon,
  IconButton,
  Input,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { focusIfLost } from '../blocks/lost-focus';
import { useTeam, useTeamView, type TeamCall } from '../blocks/scripted-team';
import { AGENDA, BIG, partsOfKey, type Act } from '../data/agenda';
import { QUESTIONS, isMuted } from '../data/bigRoom';
import { isDealer } from '../data/dealers';
import { Disc } from './Audience';
import { useHumbrook } from './humbrook';
import { useAct } from './useBigRoom';

const HOSTS = AGENDA.find(({ id }) => id === BIG)!.hosts;

/** Whoever has a hand up, the first up first. */
export const handsUp = (call: TeamCall) =>
  call.people
    .filter(({ handAt, part }) => handAt !== undefined && part !== 'talking')
    .sort((a, b) => a.handAt! - b.handAt!);

/** Whether someone was asked to the stage and hasn't come up yet. */
export function useIsAsked(call: TeamCall) {
  const { kept } = useTeamView();
  return (who: string) =>
    kept.some(({ key, value, at }) => {
      const { kind, id } = partsOfKey(key);
      const act = value as Act;
      return (
        kind === 'act' &&
        id === BIG &&
        act.does === 'up' &&
        act.who === who &&
        at > call.openedAt + call.seconds * 1000 - 5000
      );
    });
}

/** Does something in the call. The button may go with it, and the focus then
    goes to the name of the list it was in. */
function useActHere(here: RefObject<HTMLElement | null>) {
  const act = useAct();
  return (does: Act) => {
    const list = here.current?.closest('section');
    act(does);
    requestAnimationFrame(() => focusIfLost(list?.querySelector('h2')));
  };
}

function HandCard({
  call,
  who,
  isFirst,
}: {
  call: TeamCall;
  who: string;
  isFirst: boolean;
}) {
  const team = useTeam();
  const boxRef = useRef<HTMLDivElement>(null);
  const act = useActHere(boxRef);
  const isAsked = useIsAsked(call)(who);
  const { people } = useHumbrook();
  const person = people.find(({ id }) => id === who);
  const [text, setText] = useState<string>();
  const first = person?.first;
  const answer = () => {
    if (!text?.trim()) return;
    team.post(call.channel, `${first}, ${text.trim()}`, { call: call.id });
    act({ does: 'answer', who });
  };
  return (
    <li>
      <Box className={`hand-card${isFirst ? ' is-first' : ''}`} mb="0">
        <Disc id={who} />
        <div ref={boxRef}>
          <Strong>{person?.name}</Strong>
          <Paragraph mb="0">{QUESTIONS[who]?.asks}</Paragraph>
          {text === undefined ? (
            <Buttons mt="2" mb="0">
              {isAsked ? (
                <Span className="is-quiet" textSize="7">
                  Asked up, and on the way.
                </Span>
              ) : (
                <Button
                  size="small"
                  color={isFirst ? 'primary' : undefined}
                  className={isFirst ? undefined : 'soft-choice'}
                  onClick={() => act({ does: 'up', who })}
                >
                  <Icon name="arrow-up" size="small" />
                  <Span>
                    Bring up<Span visibility="sr-only"> {first}</Span>
                  </Span>
                </Button>
              )}
              <Button
                size="small"
                onClick={() => {
                  setText('');
                  requestAnimationFrame(() =>
                    boxRef.current?.querySelector('input')?.focus()
                  );
                }}
              >
                Answer in writing
                <Span visibility="sr-only"> for {first}</Span>
              </Button>
            </Buttons>
          ) : (
            <form
              onSubmit={event => {
                event.preventDefault();
                answer();
              }}
            >
              <Input
                mt="2"
                size="small"
                aria-label={`Your answer to ${first}`}
                value={text}
                onChange={event => setText(event.target.value)}
                message={`Goes in Dealers, to ${first}, and the hand goes down.`}
              />
              <Buttons mb="0">
                <Button type="submit" size="small" color="primary">
                  Send
                </Button>
                <Button
                  size="small"
                  color="ghost"
                  onClick={() => {
                    setText(undefined);
                    requestAnimationFrame(() =>
                      focusIfLost(boxRef.current?.querySelector('button'))
                    );
                  }}
                >
                  Cancel
                </Button>
              </Buttons>
            </form>
          )}
        </div>
      </Box>
    </li>
  );
}

export function RunningIt({ call }: { call: TeamCall }) {
  const { me } = useTeam();
  const { kept } = useTeamView();
  const stageRef = useRef<HTMLElement>(null);
  const act = useActHere(stageRef);
  const { people, person } = useHumbrook();
  const isAsked = useIsAsked(call);
  const [isEnding, setIsEnding] = useState(false);
  const hands = handsUp(call).filter(({ who }) => who !== me);
  const onStage = call.people.filter(({ part }) => part === 'talking');
  const sentDown = call.people.filter(
    ({ who, part }) => part === 'listening' && who !== me && !isDealer(who)
  );
  const isQuieted = (who: string) => isMuted(call, kept, who);
  const loud = onStage
    .map(({ who }) => who)
    .filter(who => who !== me && !isQuieted(who));
  const nameOf = (who: string) => people.find(({ id }) => id === who)?.first;
  return (
    <div className="running">
      <section aria-labelledby="running-hands">
        <Flex justifyContent="space-between" mb="2">
          <Title as="h2" id="running-hands" textSize="6" mb="0" tabIndex={-1}>
            Hands up
          </Title>
          <Span className="is-quiet">{hands.length}</Span>
        </Flex>
        {hands.length ? (
          <ul className="running-hands">
            {hands.map(({ who }, k) => (
              <HandCard key={who} call={call} who={who} isFirst={k === 0} />
            ))}
          </ul>
        ) : (
          <Paragraph className="is-quiet" mb="0">
            Nobody’s waiting. They’ll show here as they go up.
          </Paragraph>
        )}
        <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
          Whoever you bring up is asked, and comes up by themselves.
        </Paragraph>
      </section>
      <section aria-labelledby="running-stage" ref={stageRef}>
        <Flex justifyContent="space-between" alignItems="center" mb="1">
          <Title as="h2" id="running-stage" textSize="6" mb="0" tabIndex={-1}>
            On the stage
          </Title>
          <Button
            size="small"
            color="ghost"
            disabled={!loud.length}
            onClick={() => act({ does: 'mute', who: loud })}
          >
            <Icon name="microphone-slash" size="small" />
            <Span>Mute everyone else</Span>
          </Button>
        </Flex>
        <ul className="running-stage">
          {onStage.map(({ who }) => (
            <li key={who}>
              <Disc id={who} size={30} />
              <span>
                <Strong>{nameOf(who)}</Strong>
                <Span className="is-quiet" textSize="7">
                  {[
                    HOSTS.includes(who)
                      ? 'Host'
                      : isDealer(who)
                        ? 'Dealer'
                        : person(who)?.role,
                    who === me && 'you',
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Span>
              </span>
              {who !== me && (
                <>
                  {isQuieted(who) ? (
                    <Span className="is-quiet" textSize="7">
                      Muted
                    </Span>
                  ) : (
                    <Button
                      size="small"
                      onClick={() => act({ does: 'mute', who: [who] })}
                    >
                      <Icon name="microphone-slash" size="small" />
                      <Span>
                        Mute
                        <Span visibility="sr-only"> {nameOf(who)}</Span>
                      </Span>
                    </Button>
                  )}
                  {!HOSTS.includes(who) && (
                    <IconButton
                      size="small"
                      color="ghost"
                      icon={<Icon name="arrow-down" size="small" />}
                      aria-label={`Send ${nameOf(who)} back to the audience`}
                      onClick={() => act({ does: 'down', who })}
                    />
                  )}
                </>
              )}
            </li>
          ))}
          {sentDown.map(({ who }) => (
            <li key={who}>
              <Disc id={who} size={30} />
              <span>
                <Strong>{nameOf(who)}</Strong>
                <Span className="is-quiet" textSize="7">
                  In the audience
                </Span>
              </span>
              {isAsked(who) ? (
                <Span className="is-quiet" textSize="7">
                  Asked up
                </Span>
              ) : (
                <Button size="small" onClick={() => act({ does: 'up', who })}>
                  Bring up<Span visibility="sr-only"> {nameOf(who)}</Span>
                </Button>
              )}
            </li>
          ))}
        </ul>
        <Paragraph className="is-quiet" textSize="7" mt="2" mb="0">
          You can mute someone. Only they can unmute, when they next speak.
        </Paragraph>
      </section>
      <Button size="small" onClick={() => setIsEnding(true)}>
        <Icon name="phone-slash" size="small" />
        <Span>End it for everyone</Span>
      </Button>
      {isEnding && (
        <Dialog
          isOpen
          portal
          icon={null}
          title="End it for everyone?"
          message="The dealers go too. What was said stays in Dealers."
          confirmText="End the call"
          type="danger"
          onConfirm={() => {
            setIsEnding(false);
            act({ does: 'end' });
          }}
          onCancel={() => setIsEnding(false)}
        />
      )}
    </div>
  );
}
