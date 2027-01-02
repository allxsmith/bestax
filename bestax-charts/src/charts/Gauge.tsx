import React, {
  forwardRef,
  useEffect,
  useId,
  useLayoutEffect,
  useState,
} from 'react';
import { useLocale, usePrefixedClassNames } from '@allxsmith/bestax-bulma';
import { ChartFrame, type ChartSurfaceProps } from '../internal/ChartFrame';
import type { ChartTableData } from '../internal/ChartTable';
import {
  chartTokens,
  readableTextOn,
  resolveColor,
  type ChartColor,
} from '../internal/colors';
import { warnOnce } from '../internal/devWarnings';
import { useChartFormat, type ChartValueFormatter } from '../internal/format';
import {
  gaugeState,
  limitZones,
  readGauge,
  type GaugeState,
  type ReadLimit,
} from '../internal/gauge';
import {
  gaugeTicks,
  ICON_ROOM,
  layoutRound,
  layoutStraight,
  placeFigures,
  readSweep,
  ROUND_WIDTH,
  roundHeight,
  STATUS_SIZE,
  STRAIGHT,
  straightInset,
  textWidth,
  TICK_SIZE,
  type Figures,
  type Sweep,
} from '../internal/gaugeLayout';
import type { ChartBaseProps, ChartSize } from '../types';

/** A value on a gauge's scale that's trouble to go past. */
export interface GaugeLimit {
  /** Where it is on the scale. */
  value: number;
  /** Its name, such as "High limit", written in the key, the table and the status. */
  label: string;
  /**
   * The side of it that's trouble. A reading at the limit itself isn't past
   * it.
   * @defaultValue 'above'
   */
  when?: 'above' | 'below' | undefined;
  /**
   * The color of its mark and of the stretch past it.
   * @defaultValue 'danger'
   */
  color?: ChartColor | undefined;
}

/** The text a gauge writes itself, to translate. */
export interface GaugeLabels {
  /**
   * The status of a reading inside `normalRange`, and the key's name for the
   * range.
   * @defaultValue 'Normal'
   */
  normal?: string | undefined;
  /**
   * The status of a reading over `normalRange`.
   * @defaultValue 'Above normal'
   */
  aboveNormal?: string | undefined;
  /**
   * The status of a reading under `normalRange`.
   * @defaultValue 'Below normal'
   */
  belowNormal?: string | undefined;
  /**
   * The status of a reading past a limit, from the limit's `label`. Without
   * one, it reads "High limit crossed".
   */
  limitCrossed?: ((label: string) => string) | undefined;
  /**
   * The status of a reading past no limit, on a gauge with no `normalRange`.
   * @defaultValue 'Within limits'
   */
  withinLimits?: string | undefined;
  /**
   * The status of a reading over `max`, where no limit or `normalRange` says
   * more.
   * @defaultValue 'Above the scale'
   */
  aboveScale?: string | undefined;
  /**
   * The status of a reading under `min`, where no limit or `normalRange` says
   * more.
   * @defaultValue 'Below the scale'
   */
  belowScale?: string | undefined;
  /**
   * The status of a gauge with no reading.
   * @defaultValue 'No reading'
   */
  noReading?: string | undefined;
  /** Writes a range from its two ends. Without one, it reads "4 to 7". */
  range?: ((low: string, high: string) => string) | undefined;
  /**
   * Writes a limit that's trouble to go over in the data table, from its
   * value. Without one, it reads "Above 8.5".
   */
  aboveLimit?: ((value: string) => string) | undefined;
  /**
   * Writes a limit that's trouble to go under in the data table, from its
   * value. Without one, it reads "Below 1.5".
   */
  belowLimit?: ((value: string) => string) | undefined;
  /**
   * The data table's first column header.
   * @defaultValue 'Measure'
   */
  measure?: string | undefined;
  /**
   * The data table's second column header.
   * @defaultValue 'Value'
   */
  value?: string | undefined;
  /**
   * The data table's row for the reading.
   * @defaultValue 'Reading'
   */
  reading?: string | undefined;
  /**
   * The data table's row for the status.
   * @defaultValue 'Status'
   */
  status?: string | undefined;
  /**
   * The data table's row for `normalRange`.
   * @defaultValue 'Normal range'
   */
  normalRange?: string | undefined;
  /**
   * The data table's row for the scale's two ends.
   * @defaultValue 'Scale'
   */
  scale?: string | undefined;
}

/**
 * Props for the Gauge component. The helper props, the other attributes and
 * the `ref` land on its root `<figure>`.
 *
 * @extraProp {React.Ref<HTMLElement>} [ref] - Ref forwarded to the root `<figure>`.
 */
export interface GaugeProps extends Omit<
  ChartBaseProps,
  'children' | 'hasTooltip' | 'color'
> {
  /**
   * The reading. `null` is no reading, such as from a sensor that's offline:
   * the gauge says so and draws no pointer. One off the scale puts the
   * pointer at the nearest end, and the figures still give the reading.
   */
  value: number | null;
  /** The low end of the scale, which can be below zero. It has to be less than `max`. */
  min?: number | undefined;
  /** The high end of the scale. */
  max?: number | undefined;
  /** Draws the scale as a ring, open at the bottom, or as a straight bar. */
  shape?: 'round' | 'straight' | undefined;
  /**
   * Which way a straight scale runs: across, or up with `vertical`. It names
   * the way the scale itself runs, as a slider's orientation does, where
   * `BarChart`'s names the way its category axis is turned, so there
   * `vertical` bars run across. A round gauge ignores it.
   */
  orientation?: 'horizontal' | 'vertical' | undefined;
  /**
   * The readings that are normal, `[low, high]`, shaded on the scale. Both
   * ends count as normal. A reading outside it is above or below normal,
   * which the gauge writes in words.
   */
  normalRange?: readonly [number, number] | undefined;
  /**
   * The values that are trouble to go past, each marked across the scale with
   * the stretch past it hatched. A reading past one says so in words, with
   * the farthest one it's past.
   */
  limits?: readonly GaugeLimit[] | undefined;
  /**
   * An earlier reading, drawn as a hollow pointer behind the present one,
   * such as the reading an hour ago.
   */
  previousValue?: number | null | undefined;
  /** What the key and the table call `previousValue`, such as "An hour ago". */
  previousLabel?: string | undefined;
  /** The color of `normalRange`. */
  color?: ChartColor | undefined;
  /**
   * Draws ticks with their values beside the scale. One whose label would run
   * into another's is left out, and the ends of the scale come first.
   */
  hasTicks?: boolean;
  /**
   * About how many ticks the scale has, at round values, with its two ends
   * always among them. A small gauge draws fewer.
   */
  tickCount?: number | undefined;
  /** Writes the reading in figures. The data table gives it either way. */
  showValue?: boolean;
  /**
   * Writes the reading's status in words beside a shape of its own, such as
   * "Above normal", on a gauge with a `normalRange` or `limits`. Without it,
   * the status is still read by a screen reader and in the data table.
   */
  showStatus?: boolean;
  /**
   * Shows a key to the marks: the normal range, each limit and the earlier
   * reading, each with its value. Screen readers skip it, and read the same
   * from the data table.
   */
  hasLegend?: boolean;
  /** Where the key sits. */
  legendPosition?: 'top' | 'bottom' | undefined;
  /**
   * Where a round scale starts, in degrees counter-clockwise from three
   * o'clock, as `RadialBarChart` counts them. The scale runs clockwise from
   * here to `endAngle` by default, in a right-to-left page too.
   */
  startAngle?: number | undefined;
  /**
   * Where a round scale ends, in degrees, as `startAngle` is. 180 and 0 draw
   * a half ring, and an `endAngle` greater than `startAngle` runs the scale
   * counter-clockwise.
   */
  endAngle?: number | undefined;
  /** The text the gauge writes itself, to translate. */
  labels?: GaugeLabels | undefined;
  /**
   * Writes each value: the figures, the ticks, the key and the data table.
   * Without one, values are written as `useNumberFormat` writes a number, in
   * the `LocaleProvider`'s locale, with a minus sign rather than a hyphen.
   */
  valueFormatter?: ChartValueFormatter | undefined;
  /**
   * Written after the reading and the other values, such as `%` or ` bar`.
   * One that starts with a space is written smaller than the figures. The
   * ticks go without it, to save their room.
   */
  unit?: string | undefined;
  /**
   * The gauge's width, in pixels or as a percentage of its container. It's
   * drawn on the server as well as in the browser, which then fits it to the
   * width it has, so its text keeps its size in a narrow column.
   */
  width?: ChartSize | undefined;
  /**
   * The most a round gauge is tall, and how tall an upright one is, in
   * pixels. A round gauge is as tall as its ring needs at its width, up to
   * this. A straight gauge that runs across is as tall as its parts.
   */
  height?: number | undefined;
}

/** `useLayoutEffect` in the browser, which fits the gauge before it paints. */
const useBrowserLayoutEffect =
  typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** The size a straight gauge is drawn at before the browser has measured it. */
const STRAIGHT_WIDTH = 300;

/** How tall a flat scale is with its ticks, and without. */
const FLAT_HEIGHT = 60;
const BARE_HEIGHT = 40;

/**
 * The color of the pointers, the ticks and the words: the charts' own text
 * color where a page sets it, and Bulma's text color, which is stronger than
 * the other charts' ticks, where it doesn't.
 */
const TEXT = 'var(--bulma-chart-text-color, var(--bulma-text))';

/** How opaque the unfilled ring or bar is, in the text's color. */
const TRACK_OPACITY = 0.14;

/** How opaque the normal range's fill is. */
const RANGE_OPACITY = 0.45;

/** How opaque the fill under a limit's hatching is. */
const ZONE_OPACITY = 0.35;

interface Measured {
  width: number;
  height: number;
  /** Whether the page lays the gauge out right to left. */
  rtl: boolean;
}

/**
 * The size the browser gives the drawing, and its direction, which nothing
 * but the element itself knows. Nothing until it's measured, as on the
 * server and where there's no layout. The element is held in state, since
 * each shape draws one of its own, and the observer has to follow it.
 */
function useMeasured() {
  const [element, setElement] = useState<HTMLElement | null>(null);
  const [measured, setMeasured] = useState<Measured | null>(null);
  const measure = (measuredElement: HTMLElement) => {
    const width = measuredElement.clientWidth;
    const height = measuredElement.clientHeight;
    const rtl = getComputedStyle(measuredElement).direction === 'rtl';
    setMeasured(last =>
      last?.width === width && last.height === height && last.rtl === rtl
        ? last
        : { width, height, rtl }
    );
  };
  // After every render, so a direction set since is read, and the observer
  // covers a size that changes between them.
  useBrowserLayoutEffect(() => {
    if (element) measure(element);
  });
  useEffect(() => {
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(() => measure(element));
    observer.observe(element);
    return () => observer.disconnect();
  }, [element]);
  return [measured, setElement] as const;
}

/** The colors of the states' shapes, which the words beside them repeat. */
const stateColors: Record<GaugeState['kind'], ChartColor> = {
  normal: 'success',
  withinLimits: 'success',
  above: 'warning',
  below: 'warning',
  aboveScale: 'warning',
  belowScale: 'warning',
  limit: 'danger',
  empty: 'grey',
};

/**
 * A state's shape, 14 pixels square: a circle for normal, a triangle that
 * points the way the reading is out, an octagon with an exclamation mark for
 * a limit crossed, and a dash for no reading. Each is edged in the text's
 * color, which forced colors change, so it shows whatever its fill.
 */
function StateShape({ state }: { state: GaugeState }) {
  const { kind } = state;
  const color = resolveColor(
    state.kind === 'limit' ? state.limit.color : stateColors[kind]
  );
  if (kind === 'empty') {
    return <path d="M2 7H12" stroke="currentColor" strokeWidth={2} />;
  }
  return (
    <g stroke="currentColor">
      {kind === 'limit' ? (
        <>
          <path
            d="M4.4 .5H9.6L13.5 4.4V9.6L9.6 13.5H4.4L.5 9.6V4.4Z"
            fill={color}
          />
          <path
            d="M7 3V8M7 9.6V11.4"
            stroke={readableTextOn(
              state.kind === 'limit' ? state.limit.color : stateColors[kind]
            )}
            strokeWidth={2}
          />
        </>
      ) : kind === 'above' || kind === 'aboveScale' ? (
        <path d="M7 1.5L13 12.5H1Z" fill={color} />
      ) : kind === 'below' || kind === 'belowScale' ? (
        <path d="M7 12.5L1 1.5H13Z" fill={color} />
      ) : (
        <circle cx={7} cy={7} r={5} fill={color} />
      )}
    </g>
  );
}

/** A small drawing in the key or beside the words, which keeps its size. */
function Mark({
  width = 14,
  children,
}: {
  width?: number;
  children: React.ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={width}
      height={14}
      viewBox={`0 0 ${width} 14`}
      // Bulma sizes every `svg` `auto`, which outranks the attributes.
      style={{ width, height: 14, flex: 'none', marginInlineEnd: 5 }}
      fill="none"
    >
      {children}
    </svg>
  );
}

/** The hatching past a limit, in the limit's color and the text's. */
function Hatch({ id, color }: { id: string; color: string }) {
  return (
    <pattern
      id={id}
      width={5}
      height={5}
      patternUnits="userSpaceOnUse"
      patternTransform="rotate(45)"
    >
      <rect width={5} height={5} fill={color} fillOpacity={ZONE_OPACITY} />
      <rect width={1.25} height={5} fill="currentColor" fillOpacity={0.8} />
    </pattern>
  );
}

/** A minus sign for the hyphen a locale writes before a number. */
const withMinus = (text: string) =>
  text.replace(/^(\p{Cf}*)-(?=\p{Nd})/u, '$1−');

/** Keeps a value's own order of characters in a line that runs the other way. */
const isolated: React.CSSProperties = { unicodeBidi: 'plaintext' };

/** A width as CSS: pixels for a number, or the percentage as written. */
const cssSize = (size: ChartSize) =>
  typeof size === 'number' ? `${size}px` : size;

/**
 * The `Gauge` component draws one reading against a scale, round or straight, with its normal range, its limits, the value in figures and its status in words.
 *
 * It's a `meter` named by its label, whose value a screen reader reads with
 * its unit and its status, such as "9.2 bar, High limit crossed", with a data
 * table of everything the drawing shows. Each status has its own words and its
 * own shape as well as its color, and the drawing keeps the page's text color
 * in forced colors. Recharts draws no gauge, so it draws its own, and the
 * pointer moves without animation.
 *
 * @function
 * @param {GaugeProps} props - Props for the Gauge component.
 * @param {React.Ref<HTMLElement>} ref - Forwarded ref to the root `<figure>`.
 * @returns {JSX.Element} The rendered gauge.
 *
 * @example
 * <Gauge
 *   label="Line pressure"
 *   value={5.6}
 *   max={10}
 *   unit=" bar"
 *   normalRange={[4, 7]}
 *   limits={[{ value: 8.5, label: 'High limit' }]}
 * />
 */
export const Gauge = forwardRef<HTMLElement, GaugeProps>(
  (
    {
      value,
      min = 0,
      max = 100,
      shape = 'round',
      orientation = 'horizontal',
      normalRange,
      limits = [],
      previousValue,
      previousLabel = 'Earlier',
      color = 'success',
      hasTicks = true,
      tickCount = 5,
      showValue = true,
      showStatus = true,
      hasLegend = true,
      legendPosition = 'bottom',
      startAngle = 210,
      endAngle = -30,
      labels,
      valueFormatter,
      unit,
      width = '100%',
      height = 200,
      label,
      description,
      ...rest
    },
    ref
  ) => {
    const formatNumber = useChartFormat(valueFormatter, undefined);
    const plain = (number: number) =>
      valueFormatter ? formatNumber(number) : withMinus(formatNumber(number));
    const format = (number: number) => `${plain(number)}${unit ?? ''}`;
    const writeRange = (low: number, high: number) =>
      labels?.range
        ? labels.range(plain(low), format(high))
        : `${plain(low)} to ${format(high)}`;

    /** A limit's value with the side that's trouble, which hatching draws. */
    const writeLimit = ({ value, when }: ReadLimit) => {
      const text = format(value);
      return when === 'below'
        ? (labels?.belowLimit?.(text) ?? `Below ${text}`)
        : (labels?.aboveLimit?.(text) ?? `Above ${text}`);
    };

    const reading = readGauge({
      value,
      min,
      max,
      normalRange,
      limits,
      previousValue,
    });
    const isRound = shape !== 'straight';
    const isUpright = !isRound && orientation === 'vertical';
    const sweep = readSweep(startAngle, endAngle);
    const problems = [...reading.problems];
    if (isRound && !sweep) {
      problems.push({
        key: 'Gauge:angles',
        message:
          '[bestax-charts] <Gauge> needs a startAngle and an endAngle that ' +
          `differ, and was given ${startAngle} and ${endAngle}. It draws its ` +
          'usual ring.',
      });
    }
    const said = problems.map(problem => problem.message).join('\n');
    useEffect(() => {
      for (const { key, message } of problems) warnOnce(key, message);
      // What they say is what changes.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [said]);

    const state = gaugeState(reading);
    const stateText = !state
      ? ''
      : state.kind === 'limit'
        ? (labels?.limitCrossed?.(state.limit.label) ??
          `${state.limit.label} crossed`)
        : {
            normal: labels?.normal ?? 'Normal',
            above: labels?.aboveNormal ?? 'Above normal',
            below: labels?.belowNormal ?? 'Below normal',
            withinLimits: labels?.withinLimits ?? 'Within limits',
            aboveScale: labels?.aboveScale ?? 'Above the scale',
            belowScale: labels?.belowScale ?? 'Below the scale',
            empty: labels?.noReading ?? 'No reading',
          }[state.kind];
    const valueText = reading.value === null ? '' : format(reading.value);

    const scale = reading.scale;
    const gaugeClass = usePrefixedClassNames('chart-gauge', 'is-relative');
    const scaleClass = usePrefixedClassNames('chart-gauge-scale', 'is-block');
    const uprightClass = usePrefixedClassNames(
      'chart-gauge',
      'is-flex',
      'is-flex-wrap-wrap',
      'is-justify-content-center',
      'is-align-items-center',
      'is-gap-3'
    );
    const beneathClass = usePrefixedClassNames(
      'chart-gauge-reading',
      'has-text-centered'
    );
    const valueClass = usePrefixedClassNames(
      'chart-gauge-value',
      'is-size-4',
      'has-text-weight-semibold'
    );
    const unitClass = usePrefixedClassNames(
      'is-size-7',
      'has-text-weight-normal'
    );
    const statusClass = usePrefixedClassNames(
      'chart-gauge-status',
      'is-inline-flex',
      'is-align-items-center',
      'is-size-7'
    );
    const keyClass = usePrefixedClassNames(
      'chart-gauge-key',
      'is-flex',
      'is-flex-wrap-wrap',
      'is-justify-content-center',
      'is-column-gap-3',
      'is-size-7',
      legendPosition === 'top' ? 'mb-2' : 'mt-2'
    );
    const keyItemClass = usePrefixedClassNames(
      'is-inline-flex',
      'is-align-items-center'
    );

    // The pattern ids, from an id with no character a `url()` can't hold.
    const id = `gauge${useId().replace(/[^\w-]/g, '')}`;
    const [measured, plotRef] = useMeasured();
    const { dir } = useLocale();
    const rtl = measured ? measured.rtl : dir === 'rtl';

    const ticks = hasTicks && scale ? gaugeTicks(scale, tickCount, plain) : [];
    // A unit set off by a space is written smaller beside the figures. One
    // that isn't, such as `%` or `°`, is part of them.
    const isSetOff = unit !== undefined && /^\s/.test(unit);
    const figures: Figures = {
      value: !showValue
        ? ''
        : reading.value === null
          ? '–'
          : isSetOff
            ? plain(reading.value)
            : format(reading.value),
      unit: showValue && reading.value !== null && isSetOff ? unit : '',
      status: showStatus ? stateText : '',
    };

    const zones = limitZones(reading);
    const range = reading.normalRange;
    const drawnRange =
      scale && range && range[0] <= scale.max && range[1] >= scale.min
        ? range
        : null;
    const hatchOf = (index: number) => `url(#${id}-${index})`;
    const defs =
      zones.length > 0 ? (
        <defs>
          {zones.map(({ limit }, index) => (
            <Hatch
              key={index}
              id={`${id}-${index}`}
              color={resolveColor(limit.color)}
            />
          ))}
        </defs>
      ) : null;

    /** The marks of a scale, whichever way it's drawn. */
    const marks = (draw: {
      stretch: (from: number, to: number) => string;
      cross: (value: number) => string;
      pointer: (value: number, outer?: boolean) => string;
    }) =>
      scale ? (
        <>
          <path
            d={draw.stretch(scale.min, scale.max)}
            fill="currentColor"
            fillOpacity={TRACK_OPACITY}
          />
          {drawnRange ? (
            <path
              d={draw.stretch(drawnRange[0], drawnRange[1])}
              fill={resolveColor(color)}
              fillOpacity={RANGE_OPACITY}
              stroke="currentColor"
            />
          ) : null}
          {zones.map(({ limit, from, to }, index) => (
            <g key={index}>
              {from < to ? (
                <path
                  d={draw.stretch(from, to)}
                  fill={hatchOf(index)}
                  stroke="currentColor"
                />
              ) : null}
              {/* Edged in the text's color, so the mark shows in forced
                  colors whatever color it's given. */}
              <path
                d={draw.cross(limit.value)}
                stroke="currentColor"
                strokeWidth={6}
              />
              <path
                d={draw.cross(limit.value)}
                stroke={resolveColor(limit.color)}
                strokeWidth={3.5}
              />
            </g>
          ))}
          {/* The earlier pointer goes around the present one and under it,
              so both show where the two readings meet. */}
          {reading.previousValue === null ? null : (
            <path
              d={draw.pointer(reading.previousValue, true)}
              stroke="currentColor"
              strokeOpacity={0.75}
              strokeWidth={1.25}
              strokeLinejoin="round"
            />
          )}
          {reading.value === null ? null : (
            <path
              d={draw.pointer(reading.value)}
              fill="currentColor"
              stroke="currentColor"
              strokeLinejoin="round"
            />
          )}
        </>
      ) : null;

    /** The reading written in HTML, beside or under the drawing. */
    const beneath = (shown: { value: boolean; status: boolean }) => {
      const hasValue = shown.value && figures.value !== '';
      const hasStatus = shown.status && figures.status !== '';
      if (!hasValue && !hasStatus) return null;
      return (
        <div className={beneathClass}>
          {hasValue ? (
            <div
              className={valueClass}
              style={{
                color: chartTokens.label,
                lineHeight: 1.25,
                overflowWrap: 'anywhere',
              }}
            >
              <bdi>
                {figures.value}
                {figures.unit ? (
                  <span className={unitClass}>{figures.unit}</span>
                ) : null}
              </bdi>
            </div>
          ) : null}
          {hasStatus && state ? (
            <div className={statusClass}>
              <Mark>
                <StateShape state={state} />
              </Mark>
              <span>{figures.status}</span>
            </div>
          ) : null}
        </div>
      );
    };

    const drawing = (): React.ReactNode => {
      const given = typeof width === 'number' ? width : undefined;
      if (isRound) {
        const turned: Sweep = sweep ?? { start: 210, turn: -240 };
        const tall = roundHeight(turned);
        const size =
          measured && measured.width > 0 && measured.height > 0
            ? measured
            : {
                width: given ?? ROUND_WIDTH,
                height: Math.min(
                  height,
                  (given ?? ROUND_WIDTH) * tall.share + tall.pixels
                ),
              };
        const layout = layoutRound({
          width: size.width,
          height: size.height,
          sweep: turned,
          // With no scale of its own, only the ring is drawn, and any will do.
          scale: scale ?? { min: 0, max: 1 },
          ticks,
          hasOuter: scale !== null && reading.previousValue !== null,
        });
        const placed = placeFigures(layout, figures);
        const box = `0 0 ${size.width} ${size.height}`;
        const fill = {
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
        } as const;
        return (
          <>
            <div
              ref={plotRef}
              className={gaugeClass}
              // As tall as the ring and its labels need at the width it has,
              // up to `height`, which no class can give. Padding, since its
              // percentage is of the width.
              style={{
                paddingTop: `min(${Math.round(tall.share * 1000) / 10}% + ${tall.pixels}px, ${height}px)`,
              }}
            >
              <svg
                className={scaleClass}
                focusable="false"
                viewBox={box}
                // The ring and its labels sit where they're placed whichever
                // way the page runs.
                style={{ ...fill, direction: 'ltr' }}
                overflow="visible"
                fill="none"
                suppressHydrationWarning
              >
                {defs}
                {scale ? (
                  marks({
                    stretch: layout.arc,
                    cross: layout.cross,
                    pointer: layout.pointer,
                  })
                ) : (
                  <path
                    d={layout.arc(0, 1)}
                    fill="currentColor"
                    fillOpacity={TRACK_OPACITY}
                  />
                )}
                {layout.ticks.map(tick => (
                  <g key={tick.value}>
                    {tick.mark ? (
                      <path d={tick.mark} stroke="currentColor" />
                    ) : null}
                    <text
                      x={tick.x}
                      y={tick.y}
                      textAnchor={tick.anchor}
                      fontSize={TICK_SIZE}
                      fill="currentColor"
                      style={isolated}
                    >
                      {tick.text}
                    </text>
                  </g>
                ))}
                {placed && placed.status.length > 0 && state ? (
                  <g fill="currentColor" fontSize={STATUS_SIZE}>
                    <g
                      transform={`translate(${
                        placed.x +
                        (rtl
                          ? placed.statusWidth / 2 - 14
                          : -placed.statusWidth / 2)
                      } ${placed.status[0].y - 11.5})`}
                      fill="none"
                    >
                      <StateShape state={state} />
                    </g>
                    {placed.status.map(line => (
                      <text
                        key={line.y}
                        x={
                          placed.x +
                          (ICON_ROOM - placed.statusWidth / 2) * (rtl ? -1 : 1)
                        }
                        y={line.y}
                        textAnchor={rtl ? 'end' : 'start'}
                        style={isolated}
                      >
                        {line.text}
                      </text>
                    ))}
                  </g>
                ) : null}
              </svg>
              {placed && figures.value ? (
                // A drawing of its own, whose parent sets the strong text
                // color it takes, so forced colors change that too.
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    color: chartTokens.label,
                  }}
                >
                  <svg
                    className={scaleClass}
                    focusable="false"
                    viewBox={box}
                    style={fill}
                    overflow="visible"
                    fill="currentColor"
                    suppressHydrationWarning
                  >
                    <text
                      x={placed.x}
                      y={placed.y}
                      textAnchor="middle"
                      fontSize={placed.size}
                      fontWeight={600}
                      style={isolated}
                    >
                      {figures.value}
                      {figures.unit && placed.unitY === null ? (
                        <tspan fontSize={placed.unitSize} fontWeight={400}>
                          {figures.unit}
                        </tspan>
                      ) : null}
                    </text>
                    {figures.unit && placed.unitY !== null ? (
                      <text
                        x={placed.x}
                        y={placed.unitY}
                        textAnchor="middle"
                        fontSize={placed.unitSize}
                      >
                        {figures.unit.trim()}
                      </text>
                    ) : null}
                  </svg>
                </div>
              ) : null}
            </div>
            {beneath({
              value: !placed,
              status: !placed || placed.status.length === 0,
            })}
          </>
        );
      }

      const { pointer: off, track, upright } = STRAIGHT;
      if (isUpright) {
        const length = height;
        const layout = layoutStraight({
          length,
          inset: 10,
          reverse: true,
          isUpright,
          scale: scale ?? { min: 0, max: 1 },
          ticks,
        });
        const wide =
          off +
          upright +
          (ticks.length > 0
            ? 12 +
              Math.max(
                ...layout.ticks.map(tick => textWidth(tick.text, TICK_SIZE))
              )
            : 4);
        const stretch = (from: number, to: number) =>
          `M${off} ${layout.place(from)}H${off + upright}V${layout.place(to)}H${off}Z`;
        return (
          <div className={uprightClass}>
            <svg
              className={scaleClass}
              focusable="false"
              viewBox={`0 0 ${wide} ${length}`}
              style={{
                width: wide,
                height: length,
                flex: 'none',
                direction: 'ltr',
              }}
              overflow="visible"
              fill="none"
            >
              {defs}
              {scale ? (
                marks({
                  stretch,
                  cross: at =>
                    `M${off - 3} ${layout.place(at)}H${off + upright + 3}`,
                  pointer: (at, outer) => {
                    const y = layout.place(at);
                    return outer
                      ? `M${off - 0.5} ${y}L${off - 21} ${y - 11}V${y + 11}Z`
                      : `M${off - 3} ${y}L${off - 17} ${y - 6.5}V${y + 6.5}Z`;
                  },
                })
              ) : (
                <path
                  d={stretch(0, 1)}
                  fill="currentColor"
                  fillOpacity={TRACK_OPACITY}
                />
              )}
              {layout.ticks.map(tick => (
                <g key={tick.value}>
                  <path
                    d={`M${off + upright + 3} ${tick.at}h5`}
                    stroke="currentColor"
                  />
                  <text
                    x={off + upright + 12}
                    y={tick.at + 4}
                    fontSize={TICK_SIZE}
                    fill="currentColor"
                    style={isolated}
                  >
                    {tick.text}
                  </text>
                </g>
              ))}
            </svg>
            {beneath({ value: true, status: true })}
          </div>
        );
      }

      const length =
        measured && measured.width > 0
          ? measured.width
          : (given ?? STRAIGHT_WIDTH);
      const layout = layoutStraight({
        length,
        inset: straightInset(ticks, length),
        reverse: rtl,
        isUpright,
        scale: scale ?? { min: 0, max: 1 },
        ticks,
      });
      const tall = ticks.length > 0 ? FLAT_HEIGHT : BARE_HEIGHT;
      const stretch = (from: number, to: number) =>
        `M${layout.place(from)} ${off}V${off + track}H${layout.place(to)}V${off}Z`;
      return (
        <>
          {beneath({ value: true, status: true })}
          <div ref={plotRef} className={gaugeClass}>
            <svg
              className={scaleClass}
              focusable="false"
              viewBox={`0 0 ${length} ${tall}`}
              style={{ width: '100%', height: tall, direction: 'ltr' }}
              overflow="visible"
              fill="none"
              suppressHydrationWarning
            >
              {defs}
              {scale ? (
                marks({
                  stretch,
                  cross: at =>
                    `M${layout.place(at)} ${off - 3}V${off + track + 3}`,
                  pointer: (at, outer) => {
                    const x = layout.place(at);
                    return outer
                      ? `M${x} ${off - 0.5}L${x - 11} ${off - 21}H${x + 11}Z`
                      : `M${x} ${off - 3}L${x - 6.5} ${off - 17}H${x + 6.5}Z`;
                  },
                })
              ) : (
                <path
                  d={stretch(0, 1)}
                  fill="currentColor"
                  fillOpacity={TRACK_OPACITY}
                />
              )}
              {layout.ticks.map(tick => (
                <g key={tick.value}>
                  <path
                    d={`M${tick.at} ${off + track + 3}v5`}
                    stroke="currentColor"
                  />
                  <text
                    x={tick.at}
                    y={off + track + 20}
                    textAnchor="middle"
                    fontSize={TICK_SIZE}
                    fill="currentColor"
                    style={isolated}
                  >
                    {tick.text}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </>
      );
    };

    const table: ChartTableData = {
      columns: [labels?.measure ?? 'Measure', labels?.value ?? 'Value'],
      rows: [
        {
          header: labels?.reading ?? 'Reading',
          cells: [
            reading.value === null
              ? (labels?.noReading ?? 'No reading')
              : valueText,
          ],
        },
        ...(state && state.kind !== 'empty'
          ? [{ header: labels?.status ?? 'Status', cells: [stateText] }]
          : []),
        ...(range
          ? [
              {
                header: labels?.normalRange ?? 'Normal range',
                cells: [writeRange(range[0], range[1])],
              },
            ]
          : []),
        ...reading.limits.map(limit => ({
          header: limit.label,
          cells: [writeLimit(limit)],
        })),
        ...(reading.previousValue === null
          ? []
          : [
              {
                header: previousLabel,
                cells: [format(reading.previousValue)],
              },
            ]),
        ...(scale
          ? [
              {
                header: labels?.scale ?? 'Scale',
                cells: [writeRange(scale.min, scale.max)],
              },
            ]
          : []),
      ],
    };

    const entry = (
      key: string,
      mark: React.ReactNode,
      name: string,
      text: string
    ) => (
      <span key={key} className={keyItemClass}>
        {mark}
        <span>
          {name} <bdi>{text}</bdi>
        </span>
      </span>
    );
    const entries = [
      range
        ? entry(
            'range',
            <Mark width={16}>
              <rect
                x={0.5}
                y={2.5}
                width={15}
                height={9}
                fill={resolveColor(color)}
                fillOpacity={RANGE_OPACITY}
                stroke="currentColor"
              />
            </Mark>,
            labels?.normal ?? 'Normal',
            writeRange(range[0], range[1])
          )
        : null,
      ...reading.limits.map((limit, index) =>
        entry(
          `limit-${index}`,
          <Mark width={8}>
            <path d="M4 0V14" stroke="currentColor" strokeWidth={6} />
            <path
              d="M4 1V13"
              stroke={resolveColor(limit.color)}
              strokeWidth={3.5}
            />
          </Mark>,
          limit.label,
          format(limit.value)
        )
      ),
      reading.previousValue === null
        ? null
        : entry(
            'previous',
            <Mark>
              <path
                d="M7 1.5L12.5 12.5H1.5Z"
                stroke="currentColor"
                strokeWidth={1.25}
                strokeLinejoin="round"
              />
            </Mark>,
            previousLabel,
            format(reading.previousValue)
          ),
    ].filter(Boolean);
    const key =
      hasLegend && entries.length > 0 ? (
        <div className={keyClass} style={{ color: TEXT }} aria-hidden="true">
          {entries}
        </div>
      ) : null;

    // A meter has to have a value within a range, so a gauge with no reading,
    // or no scale, is an image whose name says what it shows.
    const spoken = [valueText, stateText].filter(Boolean).join(', ');
    const roleProps = (surface: ChartSurfaceProps) =>
      reading.value === null || !scale
        ? {
            role: 'img',
            'aria-label': `${label}: ${spoken}`,
            'aria-describedby': surface['aria-describedby'],
          }
        : {
            ...surface,
            role: 'meter',
            'aria-valuenow': Math.min(
              scale.max,
              Math.max(scale.min, reading.value)
            ),
            'aria-valuemin': scale.min,
            'aria-valuemax': scale.max,
            'aria-valuetext': spoken,
          };

    return (
      <ChartFrame
        ref={ref}
        label={label}
        description={description}
        table={table}
        legend={key ? { content: key, position: legendPosition } : null}
        {...rest}
      >
        {surface => (
          <div
            {...roleProps(surface)}
            // The color everything in the drawing takes with `currentColor`:
            // an svg follows its parent's in forced colors, and keeps any
            // color set inside it. Centered over its key.
            style={{
              width: cssSize(width),
              marginInline: 'auto',
              color: TEXT,
            }}
          >
            {/* Not every browser keeps a meter's content out of the tree, and
                the meter says all of it. */}
            <div aria-hidden="true">{drawing()}</div>
          </div>
        )}
      </ChartFrame>
    );
  }
);

Gauge.displayName = 'Gauge';
