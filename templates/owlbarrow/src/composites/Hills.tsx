import { Link } from 'react-router';
import { classNames } from '@allxsmith/bestax-bulma';
import { wd } from '../blocks/skelderby-world';
import { clock, figure, hourOf, since, type SourceDay } from '../data/day';
import { hill } from './shapes';
import { useIsPhone, useWidth } from './hooks';

/** Space over the first hill, for the label of a silence in it. */
const SKY = 40;
/** Space under the last one, for the hours. */
const HOURS = 32;

const STARS = [
  [8, 9, 1.5],
  [33, 22, 1],
  [57, 7, 1.2],
  [66, 33, 1.6],
  [20, 37, 1.1],
  [45, 40, 0.9],
] as const;

const inWords = ({ name, total, silences }: SourceDay) =>
  `${name}: ${figure(total)} lines${silences
    .map(
      one =>
        `, silent from ${since(one)} ${one.isOver ? `to ${clock(one.end)}` : 'until now'}`
    )
    .join('')}`;

/**
 * A hill for each source, over the last day, each against its own busiest.
 * Where one fell silent the ground is cut away, and with `isWhole` what should
 * have been there is night sky.
 */
export function Hills({
  days,
  isWhole,
}: {
  days: SourceDay[];
  isWhole: boolean;
}) {
  const isPhone = useIsPhone();
  const [widthRef, width] = useWidth<HTMLDivElement>();
  const isNarrow = width < 900;
  const step = isPhone ? 46 : 58;
  const height = isPhone ? 52 : 80;
  const left = isPhone ? 0 : isNarrow ? 130 : 150;
  const right = isPhone ? 0 : isNarrow ? 118 : 132;
  const across = Math.max(0, width - left - right);
  const last = SKY + height + (days.length - 1) * step;
  const rows = days.map((day, place) => {
    const ground = SKY + height + place * step;
    return {
      day,
      ground,
      share: days.length > 1 ? place / (days.length - 1) : 0,
      ...hill(day, { left, width: across, ground, height }),
    };
  });
  // The hours are one source's own, and a new one may have no counts yet.
  const timed = rows.find(({ day }) => day.counts.length > 0);
  const counts = timed?.day.counts ?? [];
  const hours = isPhone ? 3 : isNarrow ? 4 : 8;
  // Each on a count, also where they don't divide evenly.
  const ticks = [...new Array(Math.min(hours, counts.length)).keys()].map(
    (place, _, { length }) => Math.floor((place * counts.length) / length)
  );
  const x = timed?.x ?? (() => 0);

  return (
    <div className="hills" ref={widthRef} style={{ height: last + HOURS }}>
      {width > 0 && (
        <svg
          width={width}
          height={last + HOURS}
          role="img"
          aria-label={`Lines from each source over the last day. ${days.map(inWords).join('. ')}.`}
        >
          <defs>
            <linearGradient id="night-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--owl-night)" />
              <stop offset="1" stopColor="var(--owl-dusk)" />
            </linearGradient>
            <pattern
              id="night-stars"
              width="74"
              height="46"
              patternUnits="userSpaceOnUse"
            >
              {STARS.map(([cx, cy, r]) => (
                <circle key={cx} cx={cx} cy={cy} r={r} fill="var(--owl-star)" />
              ))}
            </pattern>
          </defs>
          {ticks.map((at, place) => (
            <text
              key={at}
              x={x(at)}
              y={last + HOURS - 6}
              textAnchor={place === 0 ? 'start' : 'middle'}
              className="hills-hour"
            >
              {place === 0 && width > 320 && `${wd(counts[0]!.time)} `}
              {hourOf(counts[at]!.time)}
            </text>
          ))}
          <text
            x={left + across}
            y={last + HOURS - 6}
            textAnchor="end"
            className="hills-hour"
          >
            Now
          </text>
          {rows.map(({ day, ground, share, parts, gaps }) => (
            <g key={day.id}>
              {parts.map(part => (
                <g key={part.key}>
                  <path
                    d={part.area}
                    fill={`color-mix(in oklab, var(--owl-near) ${Math.round(share * 100)}%, var(--owl-far))`}
                  />
                  <path d={part.edge} className="hills-edge" />
                </g>
              ))}
              <path
                d={`M${left} ${ground}H${left + across}`}
                className="hills-edge"
              />
              {isWhole &&
                gaps.map(gap =>
                  gap.silence.isLate ? (
                    <path key={gap.key} d={gap.edge} className="hills-late" />
                  ) : (
                    <g key={gap.key}>
                      <path d={gap.area} fill="url(#night-sky)" />
                      <path d={gap.area} fill="url(#night-stars)" />
                      <path d={gap.edge} className="hills-usual" />
                    </g>
                  )
                )}
              {!isPhone && (
                <text
                  x={left + across + 18}
                  y={ground - 2}
                  className={classNames('hills-count', {
                    'is-silent': day.silence && isWhole,
                  })}
                >
                  {day.silence && isWhole
                    ? 'Silent'
                    : `${figure(day.lastHour)} an hour`}
                </text>
              )}
            </g>
          ))}
          {isWhole &&
            rows.flatMap(({ day, ground, gaps }) =>
              gaps
                .filter(gap => !gap.silence.isLate)
                .map(gap => {
                  const wide = isPhone ? 84 : 130;
                  const flag = Math.max(
                    left,
                    Math.min(
                      left + across - wide,
                      gap.left - (isPhone ? wide / 2 : wide)
                    )
                  );
                  return (
                    <g key={`${day.id} ${gap.key}`}>
                      <path
                        d={`M${gap.left} ${ground + 3}V${gap.top - 30}`}
                        className="hills-pole"
                      />
                      <rect
                        x={flag}
                        y={gap.top - 54}
                        width={wide}
                        height="28"
                        rx="14"
                        className="hills-flag"
                      />
                      <text
                        x={flag + wide / 2}
                        y={gap.top - 35}
                        textAnchor="middle"
                        className="hills-flag-words"
                      >
                        {gap.silence.isOlder
                          ? 'All along'
                          : clock(gap.silence.start)}
                        {!isPhone && ', silent'}
                      </text>
                      {gap.right - gap.left > 230 && (
                        <text
                          x={(gap.left + gap.right) / 2 - 26}
                          y={ground - 8}
                          textAnchor="middle"
                          className="hills-missing"
                        >
                          About {figure(gap.silence.missing)} lines missing
                        </text>
                      )}
                    </g>
                  );
                })
            )}
        </svg>
      )}
      <ul className="hills-names">
        {rows.map(({ day, ground }) => (
          <li
            key={day.id}
            style={{
              top: ground - (isPhone ? 26 : 19),
              width: isPhone ? undefined : left - 18,
            }}
          >
            <Link
              to={`/sources/${day.id}`}
              className={day.silence && isWhole ? 'is-silent' : undefined}
            >
              {day.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One source's day, small enough for a list. */
export function SmallHill({ day }: { day: SourceDay }) {
  const { parts, gaps } = hill(day, { width: 220, ground: 39, height: 36 });
  return (
    <svg
      viewBox="0 0 220 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="small-hill"
    >
      {parts.map(part => (
        <path key={part.key} d={part.area} className="small-hill-came" />
      ))}
      {gaps
        .filter(gap => !gap.silence.isLate)
        .map(gap => (
          <path key={gap.key} d={gap.area} fill="var(--owl-night)" />
        ))}
      <path d="M0 39.3H220" className="hills-edge" />
    </svg>
  );
}
