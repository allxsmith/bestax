// What a dashboard's panels hold. Each is the content of a `DashPanel` from
// the dashboard-shell block, and reads from it whether it's shown full
// screen, where a chart takes more height, and whether its legend shows.
import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  Block,
  Button,
  Cell,
  Divider,
  EmptyState,
  Flex,
  Grid,
  Icon,
  IconButton,
  Paragraph,
  Progress,
  RingProgress,
  Skeleton,
  Span,
  Strong,
  Table,
  Tag,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  ComposedChart,
  Heatmap,
  type ChartColor,
  type ChartReferenceLine,
} from '@allxsmith/bestax-charts';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { Sparkline } from '../chart-panel';
import { usePanel, useWide, type PanelData } from '../dashboard-shell';
import { PaleTag } from '../pale-tones';
import { placeMarks, useWidth, type Mark } from './marks.ts';
import './dashboard-panels.css';

export { firingIn, watch, type WatchOptions } from './watch.ts';

type Tone = 'success' | 'warning' | 'danger' | 'info';

/** What a figure has to pass to turn to a warning, and to danger. */
export interface Thresholds {
  warning?: number;
  danger?: number;
  /** Whether low is bad, as free space is, rather than high. */
  below?: boolean;
}

/**
 * The tone a value takes against its thresholds: success until it passes one,
 * as `watch` takes its limit. Give it the figure itself, not a rounded one.
 */
export function toneOf(value: number, thresholds?: Thresholds): Tone {
  if (!thresholds) return 'info';
  const { warning, danger, below = false } = thresholds;
  const past = (limit: number | undefined) =>
    limit !== undefined && (below ? value < limit : value > limit);
  return past(danger) ? 'danger' : past(warning) ? 'warning' : 'success';
}

export interface StatBodyProps {
  /** The figure, already written, such as `42.3`. */
  value: ReactNode;
  unit?: string;
  /** A line under the figure, such as what it's compared with. */
  note?: ReactNode;
  /** How far it has moved, already written, such as `+12%`, before the note. */
  delta?: ReactNode;
  /** Colors the figure, as a threshold does. */
  tone?: Tone;
  /** Where the figure has been, oldest first, drawn as a line under it. */
  trend?: readonly number[];
  /** Names the trend for a screen reader. */
  trendLabel?: string;
}

/** One figure, with its unit, a note and its trend. */
export function StatBody({
  value,
  unit,
  note,
  delta,
  tone,
  trend,
  trendLabel = 'Trend',
}: StatBodyProps) {
  const { fullScreen } = usePanel();
  // In the figure's characters: its unit is written half as large.
  const length =
    typeof value === 'string' || typeof value === 'number'
      ? String(value).length + (unit ? (unit.length + 1) / 2 : 0)
      : 0;
  const fits = length > 0 && !fullScreen;
  return (
    <Flex flexDirection="column" flexGrow="1">
      <Block mb="0" style={{ containerType: 'inline-size' }}>
        <Paragraph
          textSize={fullScreen ? '1' : fits ? undefined : '3'}
          textWeight="semibold"
          textColor={tone}
          mb="0"
          // Size 3, or as large as the tile has room for: a figure can't wrap.
          style={
            fits
              ? { fontSize: `min(var(--bulma-size-3), ${155 / length}cqi)` }
              : undefined
          }
        >
          {value}
          {unit && (
            <Span
              textSize={fits ? undefined : '6'}
              textWeight="normal"
              textColor="grey"
              ml="1"
              style={fits ? { fontSize: '0.5em' } : undefined}
            >
              {unit}
            </Span>
          )}
        </Paragraph>
      </Block>
      {(note || delta) && (
        <Paragraph textSize="7" textColor="grey" mb="2">
          {delta && <Strong mr="1">{delta}</Strong>}
          {note}
        </Paragraph>
      )}
      {trend && (
        // At the panel's foot, so the trends along a line of tiles sit level.
        <Block mt="auto" mb="0">
          <Sparkline
            label={trendLabel}
            values={trend}
            color={tone ?? 'primary'}
            height={fullScreen ? 160 : 36}
          />
        </Block>
      )}
    </Flex>
  );
}

export interface GaugeBodyProps {
  value: number;
  /** @defaultValue 100 */
  max?: number;
  /** @defaultValue '%' */
  unit?: string;
  /** The value as written in the ring, with its unit, such as a rounded one. */
  display?: string;
  /** Names the gauge for a screen reader, such as "CPU busy". */
  label: string;
  thresholds?: Thresholds;
  /** A line under the ring, such as `20 of 32 GB`, in place of its thresholds. */
  note?: ReactNode;
}

/** A ring that fills to a value, in the tone its thresholds give it. */
export function GaugeBody({
  value,
  max = 100,
  unit = '%',
  display = `${value}${unit}`,
  label,
  thresholds,
  note,
}: GaugeBodyProps) {
  const { fullScreen } = usePanel();
  const tone = toneOf(value, thresholds);
  return (
    <Flex flexDirection="column" alignItems="center" gap="1">
      <RingProgress
        value={value}
        max={max}
        label={label}
        aria-valuetext={display}
        isMeter
        isRounded
        color={tone}
        size={fullScreen ? 'large' : 'medium'}
      >
        <Strong>{display}</Strong>
      </RingProgress>
      {thresholds && !note && (
        <Paragraph textSize="7" textColor="grey" mb="0">
          {thresholds.warning !== undefined && (
            <Span mr="2">
              Warn {thresholds.warning}
              {unit}
            </Span>
          )}
          {thresholds.danger !== undefined && (
            <Span>
              Critical {thresholds.danger}
              {unit}
            </Span>
          )}
        </Paragraph>
      )}
      {note && (
        <Paragraph textSize="7" textColor="grey" mb="0">
          {note}
        </Paragraph>
      )}
    </Flex>
  );
}

export interface TimeSeriesLine {
  /** The key of its values in each row of `data`. */
  name: string;
  label: string;
  color?: ChartColor;
  /** @defaultValue 'line' */
  type?: 'line' | 'area' | 'bar';
  /** Areas or bars with one `stackId` stack. */
  stackId?: string;
  /** Draws its values below the line, as what goes out sits under what comes in. They stay positive in `data` and as written. */
  mirrored?: boolean;
  /** Dashes the line, as `5 5`, for a forecast or a limit. */
  strokeDasharray?: string;
}

export interface TimeSeriesProps {
  /** What the chart shows, for a screen reader and the chart's data table. */
  label: string;
  /** A row per moment: its time under `time`, and each series' value. */
  data: readonly Record<string, string | number>[];
  series: TimeSeriesLine[];
  unit?: string;
  /** Writes a value, in the tooltip, the axis and the legend table. */
  format?: (value: number) => string;
  /** A line across the chart where the alert fires. */
  threshold?: {
    value: number;
    label: string;
    tone?: 'warning' | 'danger';
    /**
     * Which end of the line its label sits at, so it's clear of a line that
     * crosses there. A label at the end moves off a late mark's.
     * @defaultValue 'end'
     */
    labelAt?: 'start' | 'end';
  };
  /** Moments marked on the chart, such as a deploy, by their `time`. A label with no room is left out, and its line stays. */
  marks?: Mark[];
  /**
   * Its height in pixels at the least. In a panel made taller by the one
   * beside it, it takes the room left.
   * @defaultValue 220
   */
  height?: number;
  /** The value axis's range, where it shouldn't start from zero. */
  domain?: [number | string, number | string];
  /** The value axis's marks, where the chart's own steps wouldn't read evenly. It runs from the first to the last. */
  ticks?: number[];
}

/** A chart's margins, with room at the right for half of its last time, which stands under the plot's edge. */
const roomFor = (last: string) => ({
  top: 5,
  right: 5 + last.length * 3.2,
  bottom: 5,
  left: 5,
});

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);

/**
 * Where the value axis starts and ends: at the marks or the range it was
 * given, and otherwise around the values, with a stack counted whole.
 */
const rangeOf = (
  rows: readonly Record<string, string | number>[],
  series: readonly TimeSeriesLine[],
  given?: readonly (number | string)[]
): [number, number] => {
  const heights = rows.flatMap(row => {
    const stacks: Record<string, number> = {};
    for (const { name, stackId } of series) {
      const key = stackId === undefined ? `line ${name}` : `stack ${stackId}`;
      stacks[key] = (stacks[key] ?? 0) + Number(row[name] ?? 0);
    }
    return Object.values(stacks);
  });
  const first = given?.[0];
  const last = given?.[given.length - 1];
  return [
    typeof first === 'number' ? first : Math.min(0, ...heights),
    typeof last === 'number' ? last : Math.max(0, ...heights),
  ];
};

/**
 * Series over the dashboard's time range, with a table under them of each
 * one's mean, highest and latest value, which the panel's menu hides.
 */
export function TimeSeries({
  label,
  data,
  series,
  unit,
  format,
  threshold,
  marks = [],
  height = 220,
  domain,
  ticks,
}: TimeSeriesProps) {
  const { fullScreen, legend } = usePanel();
  const [chart, width] = useWidth();
  const write =
    format ??
    ((value: number) =>
      `${Math.round(value * 10) / 10}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`);
  const mirrored = series.filter(line => line.mirrored).map(line => line.name);
  const drawn =
    mirrored.length === 0
      ? data
      : data.map(row => ({
          ...row,
          ...Object.fromEntries(
            mirrored.map(name => [name, -Number(row[name] ?? 0)])
          ),
        }));
  const last = String(data[data.length - 1]?.time ?? '');
  const margin = roomFor(last);
  const placed = placeMarks(
    marks,
    data.map(row => String(row.time)),
    width,
    margin.right
  );
  const [lowest, highest] = rangeOf(drawn, series, ticks ?? domain);
  // A line this near the bottom has the axis's times right under it.
  const isLow =
    threshold !== undefined &&
    threshold.value - lowest < 0.15 * (highest - lowest);
  const lines: ChartReferenceLine[] = [
    ...(threshold
      ? [
          {
            y: threshold.value,
            label: threshold.label,
            color: threshold.tone ?? 'danger',
            // Clear of a late mark, where the lines often jump.
            labelPosition: isLow
              ? ('insideBottomLeft' as const)
              : threshold.labelAt === 'start' ||
                  placed.some(mark => mark.side === 'before')
                ? ('insideTopLeft' as const)
                : ('insideTopRight' as const),
          },
        ]
      : []),
    ...placed.map(mark => ({
      x: mark.time,
      label: mark.label,
      color: 'info',
      labelPosition:
        mark.side === 'before'
          ? ('insideTopRight' as const)
          : ('insideTopLeft' as const),
    })),
  ];
  return (
    <>
      <ComposedChart
        ref={chart}
        label={label}
        data={drawn}
        dataKey="time"
        // What's left of each line is the chart's own props.
        series={series.map(({ mirrored: _, ...line }) => line)}
        valueFormatter={
          mirrored.length === 0 ? write : value => write(Math.abs(value))
        }
        referenceLines={lines}
        hasLegend={false}
        hasDots={false}
        height="100%"
        className="dashboard-series"
        style={
          {
            '--dashboard-series-height': `${fullScreen ? 420 : height}px`,
          } as CSSProperties
        }
        // Times far enough apart to read.
        xAxisProps={{ minTickGap: 32 }}
        chartProps={{ margin }}
        // As wide as its figures are, so one with its unit stays on a line.
        yAxisProps={{
          width: 'auto',
          ...(domain && { domain }),
          ...(ticks && { ticks, domain: [ticks[0], ticks[ticks.length - 1]] }),
        }}
      />
      {legend && (
        <Table isFullwidth isNarrow textSize="7" mt="2" mb="0">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Series</Table.Th>
              <Table.Th isAligned="right">Mean</Table.Th>
              <Table.Th isAligned="right">Max</Table.Th>
              <Table.Th isAligned="right">Last</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {series.map(line => {
              const values = data
                .map(row => row[line.name])
                .filter((value): value is number => typeof value === 'number');
              return (
                <Table.Tr key={line.name}>
                  <Table.Td>
                    {line.color && (
                      <Span
                        aria-hidden="true"
                        display="inline-block"
                        mr="2"
                        style={{
                          width: '0.75rem',
                          height: '0.1875rem',
                          verticalAlign: 'middle',
                          backgroundColor: `var(--bulma-${line.color})`,
                        }}
                      />
                    )}
                    {line.label}
                  </Table.Td>
                  {[
                    mean(values),
                    Math.max(...values),
                    values[values.length - 1],
                  ].map((value, k) => (
                    <Table.Td key={k} isAligned="right">
                      {values.length > 0 ? write(value) : 'No data'}
                    </Table.Td>
                  ))}
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      )}
    </>
  );
}

/** `lines` as areas, or bars, that stack on each other. */
export const stacked = (
  stackId: string,
  lines: TimeSeriesLine[],
  type: 'area' | 'bar' = 'area'
): TimeSeriesLine[] => lines.map(line => ({ ...line, type, stackId }));

/** A chart's rows as the table a panel's Data tab shows and its CSV saves. */
export function seriesData(
  data: readonly Record<string, string | number>[],
  series: { name: string; label: string }[],
  timeLabel = 'Time (UTC)'
): PanelData {
  return {
    columns: [
      { key: 'time', label: timeLabel },
      ...series.map(line => ({ key: line.name, label: line.label })),
    ],
    rows: data.map(row => ({ ...row })),
  };
}

export interface BarGaugeRow {
  label: string;
  value: number;
  /** @defaultValue 100 */
  max?: number;
  /** The value as written at the row's end, such as a rounded one or one that isn't a percentage. */
  display?: string;
  /** A line under the label, such as `458 of 502 GB`. */
  note?: string;
}

/**
 * A bar per row between its label and its value, each filled to the value in
 * the tone its thresholds give, or in one `color` where no value is a bad one.
 */
export function BarGauge({
  rows,
  thresholds,
  color,
}: {
  rows: BarGaugeRow[];
  thresholds?: Thresholds;
  color?: 'primary' | 'link' | 'info';
}) {
  return (
    <Flex flexDirection="column" gap="3">
      {rows.map(row => {
        const tone = color ?? toneOf(row.value, thresholds);
        const written = row.display ?? `${row.value}%`;
        return (
          <Flex key={row.label} alignItems="center" gap="3" textSize="7">
            {/* The labels share one width, so the bars start level. */}
            <Block
              mb="0"
              flexShrink="0"
              style={{ width: '32%', minWidth: 'min(5.25rem, 36%)' }}
            >
              <Span
                display="block"
                fontFamily="monospace"
                overflow="hidden"
                style={{ textOverflow: 'ellipsis' }}
              >
                {row.label}
              </Span>
              {row.note && (
                <Span display="block" textColor="grey">
                  {row.note}
                </Span>
              )}
            </Block>
            <Progress
              value={row.value}
              max={row.max ?? 100}
              size="small"
              color={tone}
              aria-label={row.label}
              aria-valuetext={written}
              mb="0"
              flexGrow="1"
            />
            <Strong
              textAlign="right"
              flexShrink="0"
              style={{ minWidth: '3.5rem' }}
            >
              {written}
            </Strong>
          </Flex>
        );
      })}
    </Flex>
  );
}

export interface HeatGridProps {
  label: string;
  /** A row per cell: its column under `x`, its row under `y`, and its `value`. */
  data: readonly { x: string; y: string; value: number }[];
  columns: readonly string[];
  rows: readonly string[];
  color?: ChartColor;
  unit?: string;
  domain?: [number, number];
  /** @defaultValue 220 */
  height?: number;
}

/** A grid of cells, darker where the value is higher: cores by time, say. */
export function HeatGrid({
  label,
  data,
  columns,
  rows,
  color = 'primary',
  unit,
  domain,
  height = 220,
}: HeatGridProps) {
  const { fullScreen, legend } = usePanel();
  return (
    <Heatmap
      label={label}
      data={data}
      dataKey={{ x: 'x', y: 'y', value: 'value' }}
      xCategories={columns}
      yCategories={rows}
      highColor={color}
      unit={unit}
      domain={domain}
      hasLegend={legend}
      xAxisProps={{ minTickGap: 24 }}
      chartProps={{ margin: roomFor(columns[columns.length - 1] ?? '') }}
      height={fullScreen ? 420 : height}
    />
  );
}

/** A value in a table's cell, with a thin bar of its share under it. */
export function CellBar({
  value,
  max = 100,
  display = `${value}%`,
  label,
  thresholds,
}: {
  value: number;
  max?: number;
  /** The value as written, which a screen reader hears too, even past `max`. */
  display?: string;
  /** Names the bar for a screen reader. */
  label: string;
  thresholds?: Thresholds;
}) {
  return (
    <>
      <Span>{display}</Span>
      <Progress
        value={value}
        max={max}
        size="small"
        color={toneOf(value, thresholds)}
        aria-label={label}
        aria-valuetext={display}
        mb="0"
      />
    </>
  );
}

export type LogLevel = 'error' | 'warn' | 'info' | 'debug';

export interface LogLine {
  id: string;
  /** The time, already written. */
  time: string;
  level: LogLevel;
  /** What wrote it, such as a unit or a service. */
  source?: string;
  message: string;
  /** Its fields, shown when the line is opened. */
  fields?: Record<string, string>;
}

const LEVELS: Record<LogLevel, { color?: Tone; label: string }> = {
  error: { color: 'danger', label: 'Error' },
  warn: { color: 'warning', label: 'Warn' },
  info: { color: 'info', label: 'Info' },
  debug: { label: 'Debug' },
};

/** A log line's level, as a tag. */
export function LevelTag({ level }: { level: LogLevel }) {
  const { color, label } = LEVELS[level];
  return color ? <PaleTag color={color}>{label}</PaleTag> : <Tag>{label}</Tag>;
}

/** Log lines, newest first, each opening to its fields. */
export function LogList({
  lines,
  empty = 'No log lines in this range.',
  actions,
}: {
  lines: LogLine[];
  empty?: string;
  /** What to do with an open line, such as buttons, shown under its fields. */
  actions?: (line: LogLine) => ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  // On a phone the time and level go above the message, which has too little
  // room beside them.
  const roomy = useWide('tablet');
  if (lines.length === 0) return <PanelEmpty title={empty} />;
  return (
    <Table isFullwidth isNarrow isHoverable isResponsive textSize="7" mb="0">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <Span visibility="sr-only">Fields</Span>
          </Table.Th>
          {roomy && <Table.Th>Time</Table.Th>}
          {roomy && <Table.Th>Level</Table.Th>}
          <Table.Th>{roomy ? 'Message' : 'Time, level and message'}</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {lines.map(line => {
          const shown = open === line.id;
          const time = (
            <Span fontFamily="monospace" textColor="grey">
              {line.time}
            </Span>
          );
          const level = <LevelTag level={line.level} />;
          return (
            <Table.Tr key={line.id}>
              <Table.Td>
                {line.fields && (
                  <IconButton
                    icon={shown ? 'chevron-down' : 'chevron-right'}
                    aria-label={`Fields of the line at ${line.time}`}
                    aria-expanded={shown}
                    size="small"
                    color="text"
                    onClick={() => setOpen(shown ? null : line.id)}
                  />
                )}
              </Table.Td>
              {roomy && <Table.Td>{time}</Table.Td>}
              {roomy && <Table.Td>{level}</Table.Td>}
              <Table.Td>
                {!roomy && (
                  <Flex alignItems="center" gap="2" mb="1">
                    {time}
                    {level}
                  </Flex>
                )}
                <Span fontFamily="monospace">
                  {line.source && <Strong mr="2">{line.source}</Strong>}
                  {line.message}
                </Span>
                {shown && line.fields && (
                  <Grid isFixed fixedCols={2} gap={1} mt="2">
                    {Object.entries(line.fields).map(([key, value]) => (
                      <Cell key={key} fontFamily="monospace">
                        <Span textColor="grey">{key}</Span> {value}
                      </Cell>
                    ))}
                  </Grid>
                )}
                {shown && line.fields && actions && (
                  <Flex flexWrap="wrap" gap="2" mt="2">
                    {actions(line)}
                  </Flex>
                )}
              </Table.Td>
            </Table.Tr>
          );
        })}
      </Table.Tbody>
    </Table>
  );
}

export type AlertState = 'firing' | 'pending' | 'ok' | 'silenced';

export interface AlertRule {
  id: string;
  name: string;
  state: AlertState;
  /** One line on what it watches, or its value now. */
  summary?: string;
  /** What it reads now, already written, such as `91.2%`. */
  value?: string;
  /** How long it has been in its state, already written, such as `6 min`: the list says which state. */
  since?: string;
}

const STATES: Record<
  AlertState,
  { color?: Tone; icon: string; label: string; since: string }
> = {
  firing: {
    color: 'danger',
    icon: 'bell',
    label: 'Firing',
    since: 'firing for',
  },
  pending: {
    color: 'warning',
    icon: 'hourglass-half',
    label: 'Pending',
    since: 'pending for',
  },
  ok: {
    color: 'success',
    icon: 'circle-check',
    label: 'OK',
    since: 'OK for',
  },
  silenced: {
    icon: 'bell-slash',
    label: 'Silenced',
    since: 'silenced for',
  },
};

// A wash of danger behind a firing rule, lighter than the soft shade a
// background helper gives, so its tag still stands out on it.
const FIRING = {
  backgroundColor:
    'color-mix(in srgb, var(--bulma-danger-soft) 45%, transparent)',
};

/**
 * Alert rules with their state, the firing ones first and tinted. The rows
 * run to the panel's edges, so its panel is a `flush` one.
 */
export function AlertList({ alerts }: { alerts: AlertRule[] }) {
  const order: AlertState[] = ['firing', 'pending', 'silenced', 'ok'];
  const sorted = [...alerts].sort(
    (a, b) => order.indexOf(a.state) - order.indexOf(b.state)
  );
  if (sorted.length === 0) return <PanelEmpty title="No alert rules here." />;
  return (
    <Flex as="ul" flexDirection="column">
      {sorted.map((alert, k) => {
        const state = STATES[alert.state];
        const firing = alert.state === 'firing';
        const StateTag = state.color && !firing ? PaleTag : Tag;
        return (
          <li key={alert.id}>
            {k > 0 && <Divider my="0" />}
            <Block px="4" py="3" mb="0" style={firing ? FIRING : undefined}>
              <Flex alignItems="flex-start" gap="3">
                <Icon name={state.icon} textColor={state.color ?? 'grey'} />
                <Block mb="0" flexGrow="1">
                  <Paragraph textWeight="semibold" mb="0">
                    {alert.name}
                  </Paragraph>
                  {alert.summary && (
                    <Paragraph textSize="7" mb="0">
                      {alert.summary}
                    </Paragraph>
                  )}
                  {(alert.value || alert.since) && (
                    <Paragraph textSize="7" mb="0">
                      {alert.value && <Strong>{alert.value}</Strong>}
                      {alert.value && alert.since && ' · '}
                      {alert.since && `${state.since} ${alert.since}`}
                    </Paragraph>
                  )}
                </Block>
                <StateTag color={state.color} isRounded flexShrink="0">
                  {state.label}
                </StateTag>
              </Flex>
            </Block>
          </li>
        );
      })}
    </Flex>
  );
}

/** A panel whose figures are still loading. */
export function PanelLoading({ lines = 4 }: { lines?: number }) {
  return (
    <Block mb="0" aria-busy="true">
      <Span visibility="sr-only">Loading</Span>
      <Skeleton variant="lines" lines={lines} />
    </Block>
  );
}

/** A panel with nothing in its range. */
export function PanelEmpty({
  title = 'No data in this range',
  description,
  children,
}: {
  title?: ReactNode;
  description?: ReactNode;
  /** An action, such as a button that widens the range. */
  children?: ReactNode;
}) {
  return (
    <EmptyState
      icon={<Icon name="chart-line" />}
      title={title}
      titleAs="h4"
      description={description}
      size="small"
    >
      {children}
    </EmptyState>
  );
}

/** A panel whose query failed, with a way to run it again. */
export function PanelError({
  message = "This panel's query failed.",
  onRetry,
}: {
  message?: ReactNode;
  onRetry?: () => void;
}) {
  return (
    <Flex
      flexDirection="column"
      alignItems="center"
      gap="2"
      py="4"
      role="alert"
    >
      <Icon name="triangle-exclamation" textColor="danger" size="medium" />
      <Title as="h4" textSize="6" mb="0">
        {message}
      </Title>
      {onRetry && (
        <Button size="small" onClick={onRetry}>
          <Icon name="rotate-right" />
          <Span>Try again</Span>
        </Button>
      )}
    </Flex>
  );
}
