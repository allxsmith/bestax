// A price over time: candles with their volume, or a line, in a section box
// with a switch between ranges and the latest price over it. The chart is
// bestax-charts', so a screen reader gets its data as a table.
import type { ReactNode } from 'react';
import {
  Flex,
  Icon,
  SegmentedControl,
  Span,
  Title,
} from '@allxsmith/bestax-bulma';
import {
  AreaChart,
  CandlestickChart,
  type ChartReferenceLine,
} from '@allxsmith/bestax-charts';
import { SectionBox, type SectionBoxProps } from '../section-box';

export interface PricePoint {
  /** When, as the axis writes it: "09:45", "Mar 4". */
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface PriceRange {
  id: string;
  /** The switch's word for it: "15m", "1D", "1 year". */
  label: string;
}

export interface PriceHistoryProps extends Omit<SectionBoxProps, 'children'> {
  /** Names the chart for a screen reader: "Brightmoth price in DDLR". */
  label: string;
  /** The range's points, oldest first. */
  points: readonly PricePoint[];
  /** Candles with volume under them, or a line of each point's close. */
  type?: 'candles' | 'line';
  /** The ranges the switch offers. Left out, there's no switch. */
  ranges?: readonly PriceRange[];
  range?: string;
  onRange?: (id: string) => void;
  /** How a price is written, on the axis, the tooltip and the figure. */
  formatPrice?: (price: number) => string;
  formatVolume?: (volume: number) => string;
  /**
   * Shows the latest close over the chart, with its change since the range's
   * first open.
   */
  figure?: boolean;
  /** Lines across the chart, such as an open order's price. */
  referenceLines?: ChartReferenceLine[];
  height?: number;
  /** A line under the chart: where the prices come from. */
  children?: ReactNode;
}

export function PriceHistory({
  label,
  points,
  type = 'candles',
  ranges,
  range,
  onRange,
  formatPrice = price => price.toFixed(2),
  formatVolume,
  figure = false,
  referenceLines,
  height = 320,
  title = 'Price',
  icon = 'fas fa-chart-column',
  actions,
  children,
  ...box
}: PriceHistoryProps) {
  const first = points[0];
  const latest = points[points.length - 1];
  const change =
    first && latest && first.open !== 0
      ? ((latest.close - first.open) / first.open) * 100
      : 0;
  const up = change >= 0;
  const hasVolume = points.some(point => point.volume !== undefined);
  const yAxisProps = { orientation: 'right' as const, width: 56 };

  return (
    <SectionBox
      title={title}
      icon={icon}
      actions={
        <>
          {actions}
          {ranges && ranges.length > 1 && (
            <SegmentedControl
              aria-label="Range"
              size="small"
              value={range ?? ranges[0].id}
              onChange={onRange}
            >
              {ranges.map(({ id, label: name }) => (
                <SegmentedControl.Segment key={id} value={id}>
                  {name}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          )}
        </>
      }
      {...box}
    >
      {figure && latest && (
        <Flex alignItems="baseline" flexWrap="wrap" gap="3" mb="2">
          {/* The figure keeps its number whole, which Bulma's titles break
              anywhere. No helper sets word-break, so it's a style. */}
          <Title as="p" size="3" mb="0" style={{ wordBreak: 'normal' }}>
            {formatPrice(latest.close)}
          </Title>
          <Span
            textColor={up ? 'success' : 'danger'}
            colorShade="on-scheme"
            textWeight="semibold"
          >
            <Icon
              name={up ? 'fas fa-arrow-up' : 'fas fa-arrow-down'}
              size="small"
              ariaLabel={up ? 'Up' : 'Down'}
            />{' '}
            {Math.abs(change).toFixed(2)}%
          </Span>
        </Flex>
      )}
      {type === 'candles' ? (
        <CandlestickChart
          label={label}
          data={points.map(point => ({ ...point }))}
          dataKey={{
            x: 'time',
            open: 'open',
            high: 'high',
            low: 'low',
            close: 'close',
            volume: hasVolume ? 'volume' : undefined,
          }}
          height={height}
          grid="horizontal"
          valueFormatter={formatPrice}
          volumeValueFormatter={formatVolume}
          referenceLines={referenceLines}
          yAxisProps={yAxisProps}
          xAxisProps={{ minTickGap: 32 }}
        />
      ) : (
        <AreaChart
          label={label}
          data={points.map(({ time, close }) => ({ time, close }))}
          dataKey="time"
          series={[
            {
              name: 'close',
              label: 'Price',
              color: up ? 'success' : 'danger',
            },
          ]}
          height={height}
          grid="horizontal"
          hasGradient
          hasDots={false}
          hasLegend={false}
          valueFormatter={formatPrice}
          referenceLines={referenceLines}
          // The axis fits the prices rather than starting from zero, where
          // a day's moves would be a flat line. The candles do so already.
          yAxisProps={{ ...yAxisProps, domain: ['auto', 'auto'] }}
          xAxisProps={{ minTickGap: 32 }}
        />
      )}
      {children}
    </SectionBox>
  );
}
