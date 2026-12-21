// What a dashboard's panels hold. Each is the content of a `DashPanel` from
// the dashboard-shell block, and reads from it whether it's shown full
// screen, where a chart takes more height, and whether its legend shows.
import { useState, type ReactNode } from 'react';
import {
  Block,
  Button,
  Cell,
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
import { usePanel, type PanelData } from '../dashboard-shell';

type Tone = 'success' | 'warning' | 'danger' | 'info';

/** Where a figure turns to a warning, and to danger. */
export interface Thresholds {
  warning?: number;
  danger?: number;
  /** Whether low is bad, as free space is, rather than high. */
  below?: boolean;
}

/** The tone a value takes against its thresholds: success until it crosses one. */
export function toneOf(value: number, thresholds?: Thresholds): Tone {
  if (!thresholds) return 'info';
  const { warning, danger, below = false } = thresholds;
  const past = (limit: number | undefined) =>
    limit !== undefined && (below ? value <= limit : value >= limit);
  return past(danger) ? 'danger' : past(warning) ? 'warning' : 'success';
}

export interface StatBodyProps {
  /** The figure, already written, such as `42.3`. */
  value: ReactNode;
  unit?: string;
  /** A line under the figure, such as what it's compared with. */
  note?: ReactNode;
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
  tone,
  trend,
  trendLabel = 'Trend',
}: StatBodyProps) {
  const { fullScreen } = usePanel();
  return (
    <Block mb="0">
      <Paragraph
        textSize={fullScreen ? '1' : '3'}
        textWeight="semibold"
        textColor={tone}
        mb="0"
      >
        {value}
        {unit && (
          <Span textSize="6" textWeight="normal" textColor="grey" ml="1">
            {unit}
          </Span>
        )}
      </Paragraph>
      {note && (
        <Paragraph textSize="7" textColor="grey" mb="0">
          {note}
        </Paragraph>
      )}
      {trend && (
        <Sparkline
          label={trendLabel}
          values={trend}
          color={tone ?? 'primary'}
          height={fullScreen ? 160 : 36}
        />
      )}
    </Block>
  );
}

export interface GaugeBodyProps {
  value: number;
  /** @defaultValue 100 */
  max?: number;
  /** @defaultValue '%' */
  unit?: string;
  /** Names the gauge for a screen reader, such as "CPU busy". */
  label: string;
  thresholds?: Thresholds;
  note?: ReactNode;
}

/** A ring that fills to a value, in the tone its thresholds give it. */
export function GaugeBody({
  value,
  max = 100,
  unit = '%',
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
        isMeter
        isRounded
        color={tone}
        size={fullScreen ? 'large' : 'medium'}
      >
        <Strong>
          {value}
          {unit}
        </Strong>
      </RingProgress>
      {thresholds && (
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
  threshold?: { value: number; label: string; tone?: 'warning' | 'danger' };
  /** Moments marked on the chart, such as a deploy, by their `time`. */
  marks?: { time: string; label: string }[];
  /** @defaultValue 220 */
  height?: number;
  /** The value axis's range, where it shouldn't start from zero. */
  domain?: [number | string, number | string];
}

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);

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
}: TimeSeriesProps) {
  const { fullScreen, legend } = usePanel();
  const write =
    format ??
    ((value: number) =>
      `${Math.round(value * 10) / 10}${unit ? (unit === '%' ? '%' : ` ${unit}`) : ''}`);
  const lines: ChartReferenceLine[] = [
    ...(threshold
      ? [
          {
            y: threshold.value,
            label: threshold.label,
            color: threshold.tone ?? 'danger',
          },
        ]
      : []),
    ...marks.map(mark => ({ x: mark.time, label: mark.label, color: 'info' })),
  ];
  return (
    <>
      <ComposedChart
        label={label}
        data={data}
        dataKey="time"
        series={series}
        valueFormatter={write}
        referenceLines={lines}
        hasLegend={false}
        hasDots={false}
        height={fullScreen ? 420 : height}
        yAxisProps={domain ? { domain } : undefined}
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
                  <Table.Td>{line.label}</Table.Td>
                  <Table.Td isAligned="right">{write(mean(values))}</Table.Td>
                  <Table.Td isAligned="right">
                    {write(Math.max(...values))}
                  </Table.Td>
                  <Table.Td isAligned="right">
                    {write(values[values.length - 1])}
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      )}
    </>
  );
}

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
  /** The value as written at the row's end, where it isn't a percentage. */
  display?: string;
}

/** A bar per row, each filled to its value in the tone its thresholds give. */
export function BarGauge({
  rows,
  thresholds,
}: {
  rows: BarGaugeRow[];
  thresholds?: Thresholds;
}) {
  return (
    <Flex flexDirection="column" gap="3">
      {rows.map(row => (
        <Block key={row.label} mb="0">
          <Flex justifyContent="space-between" textSize="7" mb="1">
            <Span>{row.label}</Span>
            <Strong>{row.display ?? `${row.value}%`}</Strong>
          </Flex>
          <Progress
            value={row.value}
            max={row.max ?? 100}
            size="small"
            color={toneOf(row.value, thresholds)}
            aria-label={row.label}
            mb="0"
          />
        </Block>
      ))}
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
      height={fullScreen ? 420 : height}
    />
  );
}

/** A value in a table's cell, with a thin bar of its share under it. */
export function CellBar({
  value,
  max = 100,
  display,
  label,
  thresholds,
}: {
  value: number;
  max?: number;
  display?: string;
  /** Names the bar for a screen reader. */
  label: string;
  thresholds?: Thresholds;
}) {
  return (
    <>
      <Span>{display ?? `${value}%`}</Span>
      <Progress
        value={value}
        max={max}
        size="small"
        color={toneOf(value, thresholds)}
        aria-label={label}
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
  return (
    <Tag color={color} isLight={color !== undefined}>
      {label}
    </Tag>
  );
}

/** Log lines, newest first, each opening to its fields. */
export function LogList({
  lines,
  empty = 'No log lines in this range.',
}: {
  lines: LogLine[];
  empty?: string;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (lines.length === 0) return <PanelEmpty title={empty} />;
  return (
    <Table isFullwidth isNarrow isHoverable isResponsive textSize="7" mb="0">
      <Table.Thead>
        <Table.Tr>
          <Table.Th>
            <Span visibility="sr-only">Fields</Span>
          </Table.Th>
          <Table.Th>Time</Table.Th>
          <Table.Th>Level</Table.Th>
          <Table.Th>Message</Table.Th>
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {lines.map(line => {
          const shown = open === line.id;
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
              <Table.Td>
                <Span fontFamily="monospace" textColor="grey">
                  {line.time}
                </Span>
              </Table.Td>
              <Table.Td>
                <LevelTag level={line.level} />
              </Table.Td>
              <Table.Td>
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
  /** How long it has been in its state, already written. */
  since?: string;
}

const STATES: Record<
  AlertState,
  { color?: Tone; icon: string; label: string }
> = {
  firing: { color: 'danger', icon: 'bell', label: 'Firing' },
  pending: { color: 'warning', icon: 'hourglass-half', label: 'Pending' },
  ok: { color: 'success', icon: 'circle-check', label: 'OK' },
  silenced: { icon: 'bell-slash', label: 'Silenced' },
};

/** Alert rules with their state, the firing ones first. */
export function AlertList({ alerts }: { alerts: AlertRule[] }) {
  const order: AlertState[] = ['firing', 'pending', 'silenced', 'ok'];
  const sorted = [...alerts].sort(
    (a, b) => order.indexOf(a.state) - order.indexOf(b.state)
  );
  if (sorted.length === 0) return <PanelEmpty title="No alert rules here." />;
  return (
    <Flex as="ul" flexDirection="column" gap="3">
      {sorted.map(alert => {
        const state = STATES[alert.state];
        return (
          <li key={alert.id}>
            <Flex alignItems="flex-start" gap="3">
              <Icon name={state.icon} textColor={state.color ?? 'grey'} />
              <Block mb="0" flexGrow="1">
                <Paragraph textWeight="semibold" mb="0">
                  {alert.name}
                </Paragraph>
                {alert.summary && (
                  <Paragraph textSize="7" textColor="grey" mb="0">
                    {alert.summary}
                  </Paragraph>
                )}
              </Block>
              <Flex flexDirection="column" alignItems="flex-end" gap="1">
                <Tag
                  color={state.color}
                  isLight={state.color !== undefined}
                  isRounded
                >
                  {state.label}
                </Tag>
                {alert.since && (
                  <Span textSize="7" textColor="grey">
                    {alert.since}
                  </Span>
                )}
              </Flex>
            </Flex>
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
