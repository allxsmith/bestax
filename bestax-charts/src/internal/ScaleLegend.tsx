import { usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import { chartTokens } from './colors';
import type { ChartFormat } from './format';
import type { ColorScale } from './grid';

/** How many pieces the legend's strip of colors is drawn in. */
const STRIP_STEPS = 40;
const STRIP_WIDTH = 200;
const STRIP_HEIGHT = 12;

/** The swatch the legend shows for a mark with no value. */
export interface ScaleLegendEmpty {
  /** What a mark with no value is called, such as "No data". */
  label: string;
  /**
   * The CSS color the chart fills such a mark with, shown as a filled
   * swatch. Without one, the swatch is hatched, as a heatmap's empty cell is.
   */
  fill?: string | undefined;
}

interface ScaleLegendProps {
  scale: ColorScale;
  format: ChartFormat;
  title: string | undefined;
  /**
   * The swatch for a mark with no value, when the chart has one to show. A
   * blank label leaves it off.
   */
  empty: ScaleLegendEmpty | undefined;
  position: 'top' | 'bottom';
}

/** The legend's swatch for a mark with no value: filled, or hatched. */
function EmptySwatch({ fill }: { fill: string | undefined }) {
  return (
    <svg focusable="false" width="12" height="12" viewBox="0 0 12 12">
      {fill ? (
        <rect
          x="0.5"
          y="0.5"
          width="11"
          height="11"
          fill={fill}
          stroke={chartTokens.grid}
        />
      ) : (
        <>
          <rect
            x="0.5"
            y="0.5"
            width="11"
            height="11"
            fill="none"
            stroke={chartTokens.grid}
          />
          <path
            d="M-3 6 L6 -3 M0 12 L12 0 M6 15 L15 6"
            stroke={chartTokens.grid}
            strokeWidth="1.5"
          />
        </>
      )}
    </svg>
  );
}

/**
 * A color scale's legend: its title, a strip of its colors with the values at
 * its ends and its middle, and a swatch for a mark with no value. It's a key
 * to the colors, so screen readers skip it and read each value from the data
 * table.
 */
export function ScaleLegend({
  scale,
  format,
  title,
  empty: given,
  position,
}: ScaleLegendProps) {
  // A swatch with no label is a key to nothing, so a blank one, such as a
  // label translated as `''`, leaves it off.
  const empty = given?.label ? given : undefined;
  const legendClass = usePrefixedClassNames(
    'chart-scale',
    'is-flex',
    'is-flex-wrap-wrap',
    'is-justify-content-center',
    'is-align-items-center',
    'is-gap-2',
    'is-size-7',
    position === 'top' ? 'mb-2' : 'mt-2'
  );
  const emptyClass = usePrefixedClassNames(
    'is-flex',
    'is-align-items-center',
    'is-gap-1'
  );
  const [from, ...rest] = scale.stops;
  const to = rest[rest.length - 1];
  const ticks: {
    value: number;
    x: number;
    anchor: 'start' | 'middle' | 'end';
  }[] = [
    { value: from, x: 0, anchor: 'start' },
    ...(scale.stops.length === 3
      ? [{ value: rest[0], x: STRIP_WIDTH / 2, anchor: 'middle' as const }]
      : []),
    { value: to, x: STRIP_WIDTH, anchor: 'end' },
  ];
  const step = STRIP_WIDTH / STRIP_STEPS;
  // A chart with no values has no span to show, only its empty marks.
  if (!scale.isKnown && !empty) return null;
  return (
    <div className={legendClass} aria-hidden="true">
      {scale.isKnown && title ? <span>{title}</span> : null}
      {scale.isKnown ? (
        <svg
          focusable="false"
          width={STRIP_WIDTH}
          height={STRIP_HEIGHT + 18}
          viewBox={`0 0 ${STRIP_WIDTH} ${STRIP_HEIGHT + 18}`}
        >
          {Array.from({ length: STRIP_STEPS }, (_, index) => (
            <rect
              key={index}
              x={index * step}
              y={0}
              // A hair wider than its step, so no seam shows between pieces.
              width={step + 0.5}
              height={STRIP_HEIGHT}
              fill={scale.colorOf(scale.valueAt((index + 0.5) / STRIP_STEPS))}
            />
          ))}
          {ticks.map(tick => (
            <text
              key={tick.anchor}
              x={tick.x}
              y={STRIP_HEIGHT + 14}
              textAnchor={tick.anchor}
              fill={chartTokens.text}
              fontSize={12}
            >
              {format(tick.value)}
            </text>
          ))}
        </svg>
      ) : null}
      {empty ? (
        <span className={emptyClass}>
          <EmptySwatch fill={empty.fill} />
          <span>{empty.label}</span>
        </span>
      ) : null}
    </div>
  );
}
