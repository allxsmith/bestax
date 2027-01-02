import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Button } from '@allxsmith/bestax-bulma';
import type { Agent, Day } from '../agents';
import { clearUntil, isHalted, lineOrder } from '../reading';
import { clock, clockAm, hourAm } from '../write';
import { Signal, SignalBox, Train } from './art';
import { placeOf } from './places';

/** Where the tracks start, how far down the first one is, and how tall a row is. */
const LEFT = 212;
const TOP = 176;
const ROW = 62;
/** How many hours fit on the line. */
const HOURS = 4;

const GHOST = {
  stroke: 'var(--clackbox-ghost)',
  strokeWidth: 2.5,
  strokeDasharray: '3 6',
};

/** What a row's drawing says, in a sentence. */
export function rowText(agent: Agent, day: Day) {
  const { state, question, answered, at, start, end, steps } = agent;
  const done = `${steps} ${steps === 1 ? 'step' : 'steps'} done.`;
  if (state === 'later')
    return `Starts at ${clockAm(start)} and should be done by ${clockAm(end)}.`;
  if (state === 'done') return `Done at ${clockAm(end)}. ${done}`;
  if (state === 'paused') return `Paused. ${done}`;
  if (state === 'stopped') return `Stopped at ${clockAm(at)}. ${done}`;
  if (isHalted(agent) && question)
    return `${state === 'stuck' ? 'Stuck' : 'Waiting for you'} since ${clockAm(at)}, ${day.now - at} minutes ago: ${question.short}. ${done}`;
  if (day.isHeld) return `Held after the step it’s on. ${done}`;
  if (question)
    return `Running. Expects to stop at about ${clockAm(question.at)} to ask: ${question.short}. ${done}`;
  return `Running, with nothing to ask${answered ? ' now you’ve answered' : ''}. Done at about ${clockAm(end)}. ${done}`;
}

/** Every agent as a train on a track of its own, with the morning along it. */
export function Line({ day }: { day: Day }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1296);
  useLayoutEffect(() => {
    const frame = ref.current;
    if (!frame) return;
    const measure = () => setWidth(frame.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const rows = lineOrder(day);
  const open = (Math.floor(day.now / 60) - 1) * 60;
  const close = open + HOURS * 60;
  const right = width - 20;
  const x = (time: number) =>
    LEFT +
    ((Math.min(Math.max(time, open), close) - open) / (close - open)) *
      (right - LEFT);
  const height = TOP + rows.length * ROW + 20;
  const now = x(day.now);
  const until = clearUntil(day);
  const clear = until === null ? right : x(until);
  const hours = Array.from(
    { length: HOURS + 1 },
    (_, hour) => open + hour * 60
  );
  const halves = Array.from(
    { length: HOURS * 2 + 1 },
    (_, half) => open + half * 30
  );

  return (
    <div className="line" ref={ref} style={{ height }}>
      <svg width={width} height={height} aria-hidden="true">
        <defs>
          <linearGradient id="line-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--clackbox-sky)" />
            <stop offset="1" stopColor="var(--clackbox-sky-low)" />
          </linearGradient>
          <pattern
            id="line-stuck"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="12" height="12" fill="#f2b21b" />
            <rect width="6" height="12" fill="#15171b" />
          </pattern>
        </defs>
        <Country width={width} />
        <Wires at={halves.map(x)} />
        <rect
          y={TOP - 26}
          width={width}
          height={27}
          fill="var(--clackbox-bar)"
        />
        {hours.map((time, index) => (
          <text
            key={time}
            x={x(time) - (index === HOURS ? 4 : 0)}
            y={TOP - 8}
            textAnchor={index === HOURS ? 'end' : 'middle'}
            className="line-hour"
          >
            {clock(time)}
          </text>
        ))}
        {day.isHeld ? null : (
          <rect
            className="line-clear"
            x={now}
            y={TOP + 1}
            width={Math.max(clear - now, 0)}
            height={height - TOP}
          />
        )}
        {hours.slice(1, -1).map(time => (
          <path
            key={time}
            d={`M${x(time)} ${TOP + 1}V${height}`}
            stroke="var(--bulma-border)"
          />
        ))}
        {rows.map((agent, index) => (
          <g
            key={agent.id}
            className="line-row"
            style={{ transform: `translateY(${TOP + index * ROW + 46}px)` }}
          >
            {index > 0 ? (
              <path
                d={`M0-46H${width}`}
                stroke="var(--bulma-border)"
                opacity={0.7}
              />
            ) : null}
            <Track agent={agent} day={day} x={x} close={close} />
          </g>
        ))}
        <SignalBox x={now} y={TOP - 26} scale={0.96} />
        <path
          d={`M${now} ${TOP - 26}V${height}`}
          stroke="var(--bulma-text)"
          strokeWidth={2.5}
        />
        <rect
          x={now - 46}
          y={TOP - 26}
          width={92}
          height={27}
          fill="var(--bulma-scheme-main)"
          stroke="var(--bulma-text)"
          strokeWidth={2.5}
        />
        <text x={now} y={TOP - 7.5} textAnchor="middle" className="line-now">
          {`Now ${clock(day.now)}`}
        </text>
        {day.isHeld || until === null ? null : (
          <path className="line-until" d={`M${clear} ${TOP + 1}V${height}`} />
        )}
      </svg>
      <ol aria-label="Every agent, from the one that has waited longest">
        {rows.map((agent, index) => (
          <li key={agent.id} style={{ top: TOP + index * ROW }}>
            <Link className="line-name" to={placeOf(agent)}>
              {agent.setup.name}
            </Link>
            <span className="line-on">{agent.on}</span>
            <span className="is-sr-only">{rowText(agent, day)}</span>
            {isHalted(agent) && agent.question && !day.isHeld ? (
              <div
                className={`line-card is-${agent.state}`}
                style={{ left: now + 16 }}
              >
                <span aria-hidden="true">{day.now - agent.at} min</span>
                <strong aria-hidden="true">{agent.question.short}</strong>
                <Button
                  as={Link}
                  to={placeOf(agent)}
                  color="primary"
                  size="small"
                >
                  Look
                  <span className="is-sr-only">
                    {' '}
                    at what {agent.setup.name} asks
                  </span>
                </Button>
              </div>
            ) : null}
          </li>
        ))}
      </ol>
      <span className="is-sr-only">{`The line runs from ${hourAm(open / 60)} to ${hourAm(close / 60)}.`}</span>
    </div>
  );
}

/** One agent's track: black behind it, green ahead, red while it waits. */
function Track({
  agent,
  day,
  x,
  close,
}: {
  agent: Agent;
  day: Day;
  x: (time: number) => number;
  close: number;
}) {
  const { state, question, answered, color, steps } = agent;
  const start = x(agent.start);
  const now = x(day.now);
  const end = x(agent.end);
  const isPast = agent.end >= close;
  if (state === 'later')
    return (
      <>
        <path d={`M${start} 0H${end}`} {...GHOST} />
        <Train x={start} y={-1} color={color} isGhost />
        <Words
          x={start + 12}
          strong={`Starts ${clock(agent.start)}`}
          text={day.isHeld ? 'if you let it' : `done by ${clock(agent.end)}`}
        />
      </>
    );

  const isStopped =
    isHalted(agent) || state === 'stopped' || state === 'paused';
  const front = x(state === 'working' ? day.now : agent.at);
  const next = question && state === 'working' ? x(question.at) : null;
  const isRunning = state === 'working' && !day.isHeld;
  // The signal it has passed since you answered, or that now lets it through.
  const passed = answered?.question;
  return (
    <>
      <Sleepers from={start} to={front} color="var(--clackbox-rail)" />
      <path
        d={`M${start} 0H${front}`}
        stroke="var(--clackbox-rail)"
        strokeWidth={3.5}
      />
      {isHalted(agent) ? (
        <path
          d={`M${front + 5} 0H${now - 2}`}
          stroke={
            state === 'stuck' ? 'url(#line-stuck)' : 'var(--clackbox-stop)'
          }
          strokeWidth={9}
        />
      ) : null}
      {isStopped ? <path d={`M${now} 0H${end}`} {...GHOST} /> : null}
      {isRunning ? (
        <>
          <Sleepers from={now} to={next ?? end} color="var(--clackbox-go)" />
          <path
            d={`M${now} 0H${next ?? end}`}
            stroke="var(--clackbox-go)"
            strokeWidth={4.5}
          />
        </>
      ) : null}
      {state === 'working' && day.isHeld ? (
        <>
          <path d={`M${now + 32} 0H${end}`} {...GHOST} />
          <Signal x={now + 30} y={1} height={36} />
        </>
      ) : null}
      {isRunning && next !== null ? (
        <>
          <path d={`M${next} 0H${end}`} {...GHOST} />
          <Signal x={next} y={1} tone="next" height={36} />
          <Words
            x={next + 14}
            strong={clock(question!.at)}
            text={question!.short}
          />
        </>
      ) : null}
      {isRunning && next === null && !isPast ? (
        <>
          <Buffer x={end} />
          <Words
            x={end + 12}
            strong={clock(agent.end)}
            text={answered ? 'done' : 'done, nothing to ask'}
          />
        </>
      ) : null}
      {isRunning && next === null && isPast ? (
        <Words x={now + 180} strong="Runs all day" text="answers without you" />
      ) : null}
      {state === 'done' ? (
        <>
          <Buffer x={end + 1} />
          <Words x={now + 16} strong={`Done ${clock(agent.end)}`} />
        </>
      ) : null}
      {state === 'stopped' || state === 'paused' ? (
        <Words
          x={now + 16}
          strong={state === 'paused' ? 'Paused' : `Stopped ${clock(agent.at)}`}
        />
      ) : null}
      {isHalted(agent) ? (
        <Signal
          x={front + 9}
          y={1}
          tone={state === 'stuck' ? 'hold' : 'stop'}
          height={36}
        />
      ) : null}
      {isRunning && passed ? (
        <Signal
          x={x(passed.at) + (passed.at <= day.now ? 9 : 0)}
          y={1}
          height={36}
          isClear
          isLeaving={passed.at <= day.now}
        />
      ) : null}
      <Train
        x={isHalted(agent) ? front - 24 : front - 2}
        y={-1}
        color={color}
        wagons={steps}
        hasSmoke={isRunning}
      />
    </>
  );
}

const Sleepers = ({
  from,
  to,
  color,
}: {
  from: number;
  to: number;
  color: string;
}) => (
  <path
    d={`M${from} 3.5H${to}`}
    stroke={color}
    strokeWidth={5}
    strokeDasharray="2.5 7.5"
  />
);

const Buffer = ({ x }: { x: number }) => (
  <path d={`M${x}-9v14`} stroke="var(--bulma-text)" strokeWidth={4} />
);

const Words = ({
  x,
  strong,
  text,
}: {
  x: number;
  strong: string;
  text?: string;
}) => (
  <text x={x} y={-13} className="line-words">
    <tspan className="is-strong">{strong}</tspan>
    {text ? <tspan dx={6}>{text}</tspan> : null}
  </text>
);

const TREES = [60, 96, 124, -416, -388, -116, -82, -52];

/** Sky, two hills and some trees, as wide as the line. */
const Country = ({ width }: { width: number }) => (
  <>
    <rect width={width} height={TOP - 20} fill="url(#line-sky)" />
    <g transform={`scale(${width / 1296} 1)`}>
      <path
        d={`M0 128C160 84 300 96 470 122S820 74 1000 104s220-14 296-18V${TOP}H0z`}
        fill="var(--clackbox-hill)"
      />
      <path
        d={`M0 148C200 118 380 150 620 138S980 126 1296 134V${TOP}H0z`}
        fill="var(--clackbox-hill-near)"
      />
    </g>
    {TREES.map((left, index) => (
      <g
        key={left}
        transform={`translate(${left < 0 ? width + left : left} ${150 - (index % 3) * 4}) scale(${1 + (index % 3) * 0.16})`}
      >
        <rect x={-1.5} y={-8} width={3} height={10} fill="#6d5a48" />
        <path d="M0-38l11 31h-22z" fill={index % 2 ? '#5f8a6c' : '#4f7a60'} />
      </g>
    ))}
  </>
);

/** A telegraph pole each half hour, and the wires between them. */
const Wires = ({ at }: { at: number[] }) => (
  <g stroke="var(--bulma-text-weak)" fill="none">
    {at.slice(1).map((to, index) => {
      const from = at[index]!;
      const middle = (from + to) / 2;
      return (
        <path
          key={to}
          opacity={0.75}
          d={`M${from - 13} 81Q${middle} 99 ${to - 13} 81M${from + 13} 81Q${middle} 99 ${to + 13} 81`}
        />
      );
    })}
    {at.map(x => (
      <path
        key={x}
        strokeWidth={3}
        d={`M${x} 74V${TOP}M${x - 15} 83.5h30M${x - 11} 93.5h22`}
      />
    ))}
  </g>
);

const KEY: [string, ReactNode][] = [
  [
    'Done so far. Each wagon is a finished step',
    <path
      key="done"
      d="M0 9h30"
      stroke="var(--clackbox-rail)"
      strokeWidth={4}
    />,
  ],
  [
    'Clear to run on its own',
    <path key="go" d="M0 9h30" stroke="var(--clackbox-go)" strokeWidth={5} />,
  ],
  [
    'Will stop here to ask',
    <g key="next" transform="translate(26 18) scale(.62)">
      <Signal tone="next" height={26} />
    </g>,
  ],
  [
    'Waiting for you',
    <path
      key="stop"
      d="M0 9h30"
      stroke="var(--clackbox-stop)"
      strokeWidth={9}
    />,
  ],
  [
    'Stuck',
    <path key="stuck" d="M0 9h30" stroke="url(#line-stuck)" strokeWidth={9} />,
  ],
  ['Not open yet', <path key="later" d="M0 9h30" {...GHOST} />],
];

/** What the tracks' colors mean. The list version of the line says it in words. */
export const LineKey = () => (
  <ul className="line-key" aria-hidden="true">
    {KEY.map(([text, picture]) => (
      <li key={text}>
        <svg width={30} height={18}>
          {picture}
        </svg>
        {text}
      </li>
    ))}
  </ul>
);
