import { SHORT, md } from '../blocks/skelderby-world';
import type { Job } from '../data/plan';
import { stitch } from './Stitches';

/** The working days the cloth shows: six weeks. */
export const DAYS = 30;

/** What half a pin's head takes, with a little to spare. */
const PIN_ROOM = 7;

/** What a pin and the date beside it take. */
const DATE_ROOM = 90;

/** Whether a patch's due date is close enough to mark. */
const isPinned = (job: Job) =>
  job.due <= DAYS && (job.late > 0 || job.due - job.end <= 3);

/**
 * The late fixes whose pins get their date written beside them. From the last
 * pin back, each takes the room its date needs, unless a pin stands in it or
 * another date has it.
 */
function datedOf(
  pins: { id: string; pin: number; isLate: boolean }[],
  width: number
) {
  const dated = new Set<string>();
  const taken: { from: number; to: number }[] = [];
  for (const { id, pin } of pins.filter(one => one.isLate).toReversed()) {
    const from = pin > width - DATE_ROOM ? pin - DATE_ROOM : pin;
    const to = from + DATE_ROOM;
    if (
      pins.some(other => other.pin > from && other.pin < to) ||
      taken.some(other => other.from < to && other.to > from)
    )
      continue;
    taken.push({ from, to });
    dated.add(id);
  }
  return dated;
}

/** The loose threads along a patch's two long edges. */
function Fray({
  x,
  y,
  width,
  height,
  color,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}) {
  const count = Math.max(1, Math.floor(width / 7));
  const d = Array.from({ length: count }, (_, place) => {
    const at = x + 4 + place * 7;
    const longer = ((place * 37) % 5) - 2;
    return `M${at} ${y}v${longer > 0 ? -5.5 : -4}M${at + 1.5} ${y + height}v${longer < 0 ? 5.5 : 4}`;
  }).join('');
  return <path d={d} stroke={color} strokeWidth="1.3" />;
}

/** A piece of a patch, in thread or in what's late. */
function Piece({
  from,
  to,
  y,
  height,
  job,
  isLate = false,
}: {
  from: number;
  to: number;
  y: number;
  height: number;
  job: Job;
  isLate?: boolean;
}) {
  const color = isLate ? 'var(--darnwick-late)' : 'var(--darnwick-thread)';
  const box = { x: from, y, width: to - from, height, rx: 2 };
  return (
    <>
      <Fray x={from} y={y} width={to - from} height={height} color={color} />
      <rect {...box} fill={color} />
      <rect {...box} fill={stitch(job.fix.severity, isLate)} />
    </>
  );
}

/**
 * One team's strip of cloth. Each patch is a fix, as wide as the days it takes,
 * and the pin is when it's due. A drawing for the eye alone: the links laid
 * over it (`Cloth`) say the same in words.
 */
export function Strip({
  jobs,
  before,
  width,
  isSmall,
}: {
  jobs: Job[];
  /** The same team's fixes at its usual hours, once hours have moved. */
  before?: Job[] | undefined;
  width: number;
  isSmall: boolean;
}) {
  const { height, top, patch } = clothSize(isSmall);
  const x = (day: number) => (day / DAYS) * width;
  const middle = top + patch / 2;
  const last = jobs.at(-1);
  // Where a pin stands: on its day, or as near as its head fits at the ends.
  const pinAt = (job: Job) =>
    Math.min(width - PIN_ROOM, Math.max(PIN_ROOM, x(job.due)));
  const dated = datedOf(
    jobs
      .filter(job => isPinned(job))
      .map(job => ({ id: job.fix.id, pin: pinAt(job), isLate: job.late > 0 })),
    width
  );

  return (
    <svg className="strip" width={width} height={height} aria-hidden="true">
      {jobs.map(job => {
        const { id } = job.fix;
        const from = x(job.start) + 1.5;
        const to = Math.max(from + 1, x(job.end) - 1.5);
        const isLate = job.late > 0;
        const pin = pinAt(job);
        // Where it turns red: on the day it's due, or all of it when it's due before it starts.
        const turn = isLate ? Math.max(from, Math.min(to, x(job.due))) : to;
        const tag = isSmall ? 38 : 46;
        const isTagLate = isLate && turn - from < tag + 10;
        const tagAt = isTagLate ? turn + 6 : from + 5;
        const isClose = isPinned(job);
        const earlier = before?.find(one => one.fix.id === id);
        const was =
          earlier &&
          last &&
          earlier.late > 0 &&
          earlier.end <= DAYS &&
          earlier.end > last.end + 0.1
            ? earlier
            : undefined;
        return (
          <g key={id}>
            {turn > from && (
              <Piece from={from} to={turn} y={top} height={patch} job={job} />
            )}
            {isLate && (
              <Piece
                from={turn}
                to={to}
                y={top}
                height={patch}
                job={job}
                isLate
              />
            )}
            {tagAt + tag < to - 2 && (
              <>
                <rect
                  x={tagAt}
                  y={middle - 10}
                  width={tag}
                  height="20"
                  rx="2"
                  fill={
                    isTagLate
                      ? 'var(--darnwick-late)'
                      : 'var(--darnwick-thread)'
                  }
                />
                <text
                  x={tagAt + tag / 2}
                  y={middle + 4.5}
                  textAnchor="middle"
                  fontSize={isSmall ? 11.5 : 13.5}
                  fontWeight="700"
                  fill={
                    isTagLate
                      ? 'var(--darnwick-on-late)'
                      : 'var(--darnwick-on-thread)'
                  }
                >
                  {id}
                </text>
              </>
            )}
            {!isSmall &&
              to < width &&
              to - from > (SHORT[id]?.length ?? 99) * 6.9 && (
                <text
                  className="strip-name"
                  x={from + 1}
                  y={top + patch + 21}
                  fontSize="14"
                >
                  {SHORT[id]}
                </text>
              )}
            {isClose && isLate && (
              <>
                <path
                  d={`M${pin} ${top - 14}V${top + patch + 5}`}
                  stroke="var(--bulma-text-strong)"
                  strokeWidth="1.6"
                />
                <circle
                  cx={pin}
                  cy={top - 17}
                  r="5.5"
                  fill="var(--darnwick-late)"
                />
                {!isSmall && dated.has(id) && (
                  <text
                    className="strip-due"
                    x={pin + (pin > width - DATE_ROOM ? -10 : 10)}
                    y={top - 12.5}
                    fontSize="13.5"
                    fontWeight="700"
                    textAnchor={pin > width - DATE_ROOM ? 'end' : 'start'}
                  >
                    due {md(job.dueOn)}
                  </text>
                )}
              </>
            )}
            {isClose && !isLate && (
              <>
                <path
                  d={`M${to} ${top + 1}Q${(to + pin) / 2} ${top - 13 + Math.min(6, (pin - to) / 40)} ${pin} ${top - 6}`}
                  stroke="var(--darnwick-thread)"
                  strokeWidth="1.6"
                  fill="none"
                  opacity=".7"
                />
                <path
                  d={`M${pin} ${top - 11}v9`}
                  stroke="var(--bulma-text-weak)"
                  strokeWidth="1.3"
                />
                <circle
                  cx={pin}
                  cy={top - 13}
                  r="3.6"
                  fill="var(--bulma-scheme-main)"
                  stroke="var(--bulma-text-weak)"
                  strokeWidth="1.6"
                />
              </>
            )}
            {was && (
              <>
                <path
                  d={`M${x(was.end)} ${top - 2}V${top + patch + 2}`}
                  stroke="var(--darnwick-late)"
                  strokeWidth="1.8"
                  strokeDasharray="4 3.5"
                />
                {(!isSmall || (last && x(was.end - last.end) > 104)) && (
                  <text
                    className="strip-was"
                    x={x(was.end) + (isSmall ? -6 : 9)}
                    y={middle + 5}
                    textAnchor={isSmall ? 'end' : 'start'}
                    fontSize={isSmall ? 12.5 : 14}
                  >
                    {id} was {md(was.doneOn)}
                  </text>
                )}
              </>
            )}
          </g>
        );
      })}
      {last && last.end > DAYS && (
        <text
          className="strip-on"
          x={width - 4}
          y={isSmall ? height - 1 : top + patch + 21}
          textAnchor="end"
          fontSize={isSmall ? 12 : 14}
          fontWeight="700"
        >
          runs on to {md(last.doneOn)}
        </text>
      )}
    </svg>
  );
}

/**
 * How tall a strip is, where its patches start, and how tall they are. A late
 * fix's pin stands 23px above its patch.
 */
export const clothSize = (isSmall: boolean) =>
  isSmall
    ? { height: 72, top: 24, patch: 32 }
    : { height: 104, top: 34, patch: 42 };
