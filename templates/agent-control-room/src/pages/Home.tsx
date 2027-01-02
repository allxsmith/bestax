import { Link } from 'react-router';
import { Button, Icon, Progress } from '@allxsmith/bestax-bulma';
import { Plate } from '../composites/art';
import { Line, LineKey } from '../composites/Line';
import { NeedCard } from '../composites/NeedCard';
import { PageHead, Panel } from '../composites/Panel';
import { placeOf } from '../composites/places';
import { UpTheLine } from '../composites/UpTheLine';
import { useDay } from '../day';
import { useIsWide, useTitle } from '../hooks';
import {
  askedToday,
  headline,
  needsYou,
  outlook,
  spentToday,
  workingOf,
} from '../reading';
import {
  clock,
  clockAm,
  count,
  longDay,
  many,
  money,
  moneyShort,
} from '../write';

/** Holds every agent, or lets them go on. */
export function HoldButton({
  text = 'Hold every agent',
  ...button
}: {
  text?: string;
  className?: string;
}) {
  const { day, send } = useDay();
  return (
    <Button
      size="large"
      onClick={() =>
        void send(
          to => to.hold(!day.isHeld),
          day.isHeld ? 'Every agent goes on.' : 'Every agent is held.'
        )
      }
      {...button}
    >
      <Icon name={day.isHeld ? 'play' : 'hand'} />
      <span>{day.isHeld ? 'Let them go on' : text}</span>
    </Button>
  );
}

function Running() {
  const { day } = useDay();
  const agents = workingOf(day);
  return (
    <Panel
      title={day.isHeld ? 'Held where they are' : 'Running on their own'}
      end={<span className="is-quiet">{many(agents.length, 'agent')}</span>}
    >
      {agents.length ? (
        <ul className="running">
          {agents.map(agent => {
            const { id, setup, on, progress, question, cost } = agent;
            return (
              <li key={id}>
                <Plate agent={agent} size={36} />
                <p className="running-words">
                  <Link to={placeOf({ ...agent, question: undefined })}>
                    {setup.name}
                  </Link>
                  <span className="is-quiet">{on}</span>
                </p>
                <div className="running-far">
                  {progress ? (
                    <Progress
                      size="small"
                      color="info"
                      value={progress.done}
                      max={progress.of}
                      aria-label={`${setup.name}, ${progress.done} of ${progress.of} done`}
                    />
                  ) : question ? (
                    <span className="is-quiet is-small">
                      Asks about {clock(question.at)}
                    </span>
                  ) : null}
                </div>
                <strong className="figure">{money(cost)}</strong>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="is-quiet">Nobody is running right now.</p>
      )}
    </Panel>
  );
}

/** How many agents the spending names before it adds up the rest. */
const NAMED = 3;

function Spending() {
  const { day } = useDay();
  const spent = spentToday(day);
  const agents = [...day.agents].sort((a, b) => b.cost - a.cost);
  const rest = agents.slice(NAMED);
  return (
    <Panel title="Today’s spending" className="spending">
      <p className="big-figure">{money(spent)}</p>
      <p className="is-quiet">
        of the {moneyShort(day.rules.limit)} a day you allow
      </p>
      <Progress
        color="info"
        value={spent}
        max={day.rules.limit}
        aria-label="Spent of today’s limit"
      />
      <dl className="ruled">
        {agents.slice(0, NAMED).map(({ id, setup, cost }) => (
          <div key={id}>
            <dt>{setup.name}</dt>
            <dd className="figure">{money(cost)}</dd>
          </div>
        ))}
        <div>
          <dt>The other {count(rest.length)}</dt>
          <dd className="figure">
            {money(rest.reduce((sum, { cost }) => sum + cost, 0))}
          </dd>
        </div>
      </dl>
    </Panel>
  );
}

export function Home() {
  useTitle('The line');
  const { day } = useDay();
  const isWide = useIsWide();
  const [first] = needsYou(day);
  const lines = headline(day);
  const { before, time, after } = outlook(day);
  const cards = askedToday(day);
  return (
    <>
      <PageHead
        over={`${longDay(day.date)}, ${clockAm(day.now)}`}
        title={lines.map(text => (
          <span key={text} className="headline">
            {text}{' '}
          </span>
        ))}
        lead={
          <>
            {before}
            {time ? <strong>{time}</strong> : null}
            {after}
          </>
        }
      >
        <HoldButton />
        {first && !day.isHeld ? (
          <Button
            as={Link}
            to={placeOf(first)}
            color="primary"
            size="large"
            className="is-wide-only"
          >
            Answer the first
          </Button>
        ) : null}
      </PageHead>
      {isWide ? (
        <>
          <Line day={day} />
          <LineKey />
        </>
      ) : null}
      {cards.length ? (
        <div className="needs">
          {cards.map(agent => (
            <NeedCard key={agent.id} agent={agent} />
          ))}
        </div>
      ) : null}
      {isWide ? null : <UpTheLine day={day} />}
      <div className="split is-wide-first">
        <Running />
        <Spending />
      </div>
    </>
  );
}
