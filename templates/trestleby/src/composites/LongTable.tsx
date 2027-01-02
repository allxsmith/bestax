// The long table, from above. Everybody who works here has a chair and a
// plate. A yellow chair is a job nobody's in, and the people who'd like it
// stand on the path up to it, a step nearer at each stage. It's a picture for
// the eye and a shortcut for the mouse: the same people are in words below it,
// for a screen reader, and each one can be reached from the keyboard further
// down the page.
import { useMemo } from 'react';
import { Link } from 'react-router';
import {
  askingFor,
  awayText,
  daysFrom,
  firstName,
  initials,
  isLate,
  nextText,
  seatsOf,
  several,
  STAGES,
  TEAMS,
  useOffice,
  waitOf,
  type Applicant,
  type Office,
  type Seat,
} from '../bakehouse';
import { ChairShape } from './Chair';

/** The table's top edge and its depth, and where each stage of a path is. */
const TABLE = { y: 418, height: 150 };
const STEP_Y = { New: 96, Talk: 166, 'Trial shift': 236, Offer: 306 };
const DOT = 17;
/** How far apart people stand on a path, and how many fit across one. */
const APART = 42;
const ACROSS = 6;

function Dot({ one, x, y }: { one: Applicant; x: number; y: number }) {
  const days = waitOf(one);
  const look = isLate(one) ? 'is-late' : days === undefined ? '' : 'is-waiting';
  return (
    <Link
      to={`/hiring/${one.job}/${one.id}`}
      tabIndex={-1}
      className={`dot ${look}`}
    >
      <title>{`${one.name}. ${nextText(one)}.`}</title>
      {look === 'is-late' && (
        <circle className="dot-ring" cx={x} cy={y} r={DOT + 4.5} />
      )}
      <circle className="dot-face" cx={x} cy={y} r={DOT} />
      <text className="dot-name" x={x} y={y + 4.8}>
        {initials(one.name)}
      </text>
      {days ? (
        <text className="dot-days" x={x} y={y + DOT + 18}>
          {days < 10 ? several(days, 'day') : `${days}d`}
        </text>
      ) : null}
    </Link>
  );
}

function Path({ seat, office }: { seat: Seat; office: Office }) {
  const job = seat.job!;
  const asking = askingFor(office, job.id);
  return (
    <g>
      <path
        className="path-floor"
        d={`M${seat.x - 126} 64q0 -12 12 -12h228q12 0 12 12L${seat.x + 32} ${TABLE.y - 62}h-64z`}
      />
      <Link to={`/hiring/${job.id}`} tabIndex={-1} className="path-job">
        <text x={seat.x} y={34}>
          {job.title}
          <tspan dx={8}>empty {several(daysFrom(job.emptySince), 'day')}</tspan>
        </text>
      </Link>
      {STAGES.map(stage => {
        const here = asking.filter(one => one.stage === stage);
        const y = STEP_Y[stage];
        if (!here.length)
          return (
            <circle
              key={stage}
              className="path-stone"
              cx={seat.x}
              cy={y}
              r={4}
            />
          );
        const shown = here.length > ACROSS ? here.slice(0, ACROSS - 1) : here;
        const more = here.length - shown.length;
        const many = shown.length + (more ? 1 : 0);
        const gap = Math.min(APART + 4, 230 / many);
        const at = (step: number) => seat.x + (step - (many - 1) / 2) * gap;
        return (
          <g key={stage}>
            {shown.map((one, step) => (
              <Dot key={one.id} one={one} x={at(step)} y={y} />
            ))}
            {more > 0 && (
              <text className="dot-more" x={at(many - 1)} y={y + 5}>
                +{more}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Place({ seat }: { seat: Seat }) {
  const { x, isTop, person, job } = seat;
  const isEmpty = !person;
  const away = person && awayText(person);
  const isNew = away?.startsWith('Starts');
  const side = isTop ? 1 : -1;
  const chairY =
    (isTop ? TABLE.y - 44 : TABLE.y + TABLE.height + 44) -
    (isEmpty ? 15 * side : 0);
  const plateY = isTop ? TABLE.y + 30 : TABLE.y + TABLE.height - 30;
  const nameY = isTop ? TABLE.y - 72 : TABLE.y + TABLE.height + 84;
  return (
    <>
      <g transform={`translate(${x} ${chairY}) scale(1 ${side})`}>
        <ChairShape look={isEmpty ? 'empty' : away ? 'away' : 'in'} />
      </g>
      {isEmpty ? (
        <circle className="plate-none" cx={x} cy={plateY} r={23} />
      ) : (
        <Link to={`/people/${person.id}`} tabIndex={-1} className="place">
          <title>{`${person.name}, ${person.job}${away ? `. ${away}` : ''}`}</title>
          <circle
            className={`plate ${job ? 'is-new' : ''}`}
            cx={x}
            cy={plateY}
            r={23}
          />
          {away && !isNew ? (
            <path
              className="napkin"
              d={`M${x - 13} ${plateY + 10}L${x} ${plateY - 15}l13 25z`}
            />
          ) : (
            <>
              {!job && (
                <circle
                  className={`plate-rim ${isNew ? 'is-dashed' : ''}`}
                  cx={x}
                  cy={plateY}
                  r={16}
                />
              )}
              <text className="plate-name" x={x} y={plateY + 5}>
                {initials(person.name)}
              </text>
            </>
          )}
          <text className="place-name" x={x} y={nameY}>
            {firstName(person.name)}
          </text>
          {away && (
            <text className="place-away" x={x} y={nameY + (isTop ? -17 : 17)}>
              {away}
            </text>
          )}
        </Link>
      )}
    </>
  );
}

const Loaf = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y}) rotate(-14)`}>
    <ellipse
      rx={27}
      ry={13}
      fill="#d99a4e"
      stroke="#9c6227"
      strokeWidth={1.6}
    />
    <path
      d="M-14 -7l6 13M-3 -9l6 15M9 -8l5 13"
      stroke="#f4d8a2"
      strokeWidth={3}
      strokeLinecap="round"
    />
  </g>
);
const Jug = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={14} fill="#f2f6ff" stroke="#8fa3cf" strokeWidth={1.6} />
    <circle r={9.5} fill="#b9d4f4" />
    <path d="M12 -6q12 6 0 13" fill="none" stroke="#8fa3cf" strokeWidth={3.5} />
  </g>
);
const FRUIT = [
  [-6, -4, '#d6453d'],
  [5, -6, '#e6a62b'],
  [0, 5, '#7fae3e'],
  [8, 4, '#d6453d'],
  [-8, 6, '#e6a62b'],
] as const;
const Bowl = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={17} fill="#f2f6ff" stroke="#8fa3cf" strokeWidth={1.6} />
    {FRUIT.map(([cx, cy, fill], at) => (
      <circle key={at} cx={cx} cy={cy} r={5.4} fill={fill} />
    ))}
  </g>
);

export function LongTable() {
  const office = useOffice();
  const { seats, stretches, width } = useMemo(() => seatsOf(office), [office]);
  const middle = TABLE.y + 75;
  const edge = { x: -20, width: width + 40 };
  return (
    <svg
      viewBox={`-76 14 ${width + 98} 664`}
      className="long-table"
      aria-hidden="true"
    >
      {STAGES.map(stage => (
        <text key={stage} className="path-stage" x={-76} y={STEP_Y[stage] + 5}>
          {stage}
        </text>
      ))}
      {seats
        .filter(({ job }) => job && !job.filledOn)
        .map(seat => (
          <Path key={seat.key} seat={seat} office={office} />
        ))}
      <rect
        className="wood-shadow"
        {...edge}
        y={TABLE.y + 7}
        height={TABLE.height}
        rx={22}
      />
      <rect
        className="wood"
        {...edge}
        y={TABLE.y}
        height={TABLE.height}
        rx={22}
      />
      {[37, 112].map(down => (
        <path
          key={down}
          className="wood-grain"
          d={`M-18 ${TABLE.y + down}h${width + 36}`}
        />
      ))}
      <rect className="runner" {...edge} y={TABLE.y + 58} height={34} />
      {stretches.map(({ team, x, width: wide }, at) => (
        <g key={team}>
          <text className="runner-team" x={x + wide / 2} y={TABLE.y + 81}>
            {TEAMS[team].name}
          </text>
          {/* Something to eat where a stretch is long enough for it. */}
          {wide >= 250 && (
            <>
              {at % 2 || wide <= 400 ? (
                <Jug x={x + (wide > 400 ? 62 : 18)} y={middle} />
              ) : (
                <Loaf x={x + 52} y={middle} />
              )}
              {at % 2 && wide > 400 ? (
                <Loaf x={x + wide - 68} y={middle} />
              ) : (
                <Bowl x={x + wide - (wide > 400 ? 64 : 30)} y={middle} />
              )}
            </>
          )}
        </g>
      ))}
      {seats.map(seat => (
        <Place key={seat.key} seat={seat} />
      ))}
    </svg>
  );
}
