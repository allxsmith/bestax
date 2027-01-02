import { Link } from 'react-router';
import { Button, Title } from '@allxsmith/bestax-bulma';
import type { Agent, Day } from '../agents';
import { clearUntil, workingOf } from '../reading';
import { clock } from '../write';
import { SignalBox, Train } from './art';
import { Panel } from './Panel';

/** Something still to come this morning. */
interface Stop {
  at: number;
  agent: Agent;
  what: string;
  isAsk: boolean;
}

function stopsOf(day: Day): Stop[] {
  const stops = day.agents.flatMap((agent): Stop[] => {
    const { state, question, start, end } = agent;
    if (state === 'later')
      return [{ at: start, agent, what: 'Starts', isAsk: false }];
    if (state !== 'working') return [];
    if (question)
      return [
        {
          at: question.at,
          agent,
          what: question.ahead ?? question.ask,
          isAsk: true,
        },
      ];
    return [{ at: end, agent, what: 'Done, nothing to ask', isAsk: false }];
  });
  return stops.sort((a, b) => a.at - b.at);
}

/** The line standing up, for a window it doesn't fit: what comes next, in order. */
export function UpTheLine({ day }: { day: Day }) {
  const until = clearUntil(day);
  const stops = day.isHeld ? [] : stopsOf(day);
  const train = workingOf(day)[0];
  return (
    <Panel className="route-panel">
      <svg
        className="route-picture"
        viewBox="0 0 390 132"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <rect width={390} height={132} fill="var(--clackbox-sky)" />
        <path
          d="M0 92C90 62 200 84 390 66V132H0z"
          fill="var(--clackbox-hill)"
        />
        <path
          d="M0 112C120 92 250 112 390 98V132H0z"
          fill="var(--clackbox-hill-near)"
        />
        <SignalBox x={92} y={126} scale={0.84} />
        <path d="M0 126h390" stroke="var(--clackbox-rail)" strokeWidth={4} />
        {train && !day.isHeld ? (
          <Train
            x={352}
            y={125}
            color={train.color}
            wagons={3}
            hasSmoke
            scale={1.1}
          />
        ) : null}
      </svg>
      <Title as="h2" className="head-4">
        Up the line
      </Title>
      <ol className="route">
        <li className="is-here">
          <strong className="route-time">{clock(day.now)}</strong>
          <span className="route-dot" aria-hidden="true" />
          <div>
            <strong>You’re here</strong>
            <p className={day.isHeld ? 'is-quiet' : 'is-go'}>
              {day.isHeld
                ? 'Every agent is held'
                : until === null
                  ? 'Nothing new expected today'
                  : `${until - day.now} minutes or so with nothing new`}
            </p>
          </div>
        </li>
        {stops.map(({ at, agent, what, isAsk }) => (
          <li key={agent.id} className={isAsk ? 'is-ask' : undefined}>
            <strong className="route-time">{clock(at)}</strong>
            <span className="route-dot" aria-hidden="true" />
            <div>
              <strong>{agent.setup.name}</strong>
              <p className="is-quiet">{what}</p>
            </div>
            {isAsk ? (
              <Button as={Link} to={`/waiting/${agent.id}`} size="small">
                Answer
                <span className="is-sr-only"> {agent.setup.name} early</span>
              </Button>
            ) : null}
          </li>
        ))}
      </ol>
    </Panel>
  );
}
