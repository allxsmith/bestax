// Chart panels: a chart from bestax-charts in a section box, with the
// panel's headline figure over it when it has one, and the small sparkline a
// KPI tile or a panel draws under a figure.
import type { ReactNode } from 'react';
import { Flex, Paragraph, Span, Title } from '@allxsmith/bestax-bulma';
import {
  AreaChart,
  LineChart,
  type ChartColor,
} from '@allxsmith/bestax-charts';
import { SectionBox, type SectionBoxProps } from '../section-box';

export interface ChartPanelProps extends SectionBoxProps {
  /** A figure over the chart, such as the latest value of what it draws. */
  figure?: ReactNode;
  /** What the figure counts, beside it. */
  figureLabel?: ReactNode;
}

/**
 * A chart in a section box: give it the box's heading, and the chart, any
 * chart from bestax-charts, as its child.
 */
export function ChartPanel({
  figure,
  figureLabel,
  children,
  ...box
}: ChartPanelProps) {
  return (
    <SectionBox {...box}>
      {/* The figure keeps its numbers whole, which Bulma's titles break
          anywhere, and its label goes under it where the row has no room
          for both. No helper sets word-break, so it's a style. */}
      {figure !== undefined && (
        <Flex alignItems="baseline" flexWrap="wrap" gap="2" mb="2">
          <Title as="p" size="3" mb="0" style={{ wordBreak: 'normal' }}>
            {figure}
          </Title>
          {figureLabel && (
            <Span textSize="7" textColor="grey">
              {figureLabel}
            </Span>
          )}
        </Flex>
      )}
      {children}
    </SectionBox>
  );
}

export interface SparklineProps {
  /** Names the line for a screen reader, which reads its values from a table. */
  label: string;
  /** The values, oldest first. */
  values: readonly number[];
  color?: ChartColor;
  /** An area under the line, faded, or the line alone. */
  area?: boolean;
  height?: number;
}

/**
 * A line with no axes, under a figure, that shows where it has been. Its
 * data table stays for a screen reader, which hears the values, not the
 * shape.
 */
export function Sparkline({
  label,
  values,
  color = 'primary',
  area = true,
  height = 40,
}: SparklineProps) {
  const data = values.map((value, k) => ({ k: k + 1, value }));
  const shared = {
    label,
    data,
    dataKey: 'k',
    series: [{ name: 'value', label, color }],
    hasXAxis: false,
    hasYAxis: false,
    grid: 'none' as const,
    hasTooltip: false,
    height,
    strokeWidth: 2,
    hasDots: false,
    // The line fills the height between its lowest and highest values, as a
    // sparkline does, rather than starting from zero.
    yAxisProps: { domain: ['dataMin', 'dataMax'] as [string, string] },
    chartProps: { margin: { top: 2, right: 0, bottom: 2, left: 0 } },
  };
  return area ? (
    <AreaChart {...shared} hasGradient />
  ) : (
    <LineChart {...shared} />
  );
}

/** A short line under a chart panel's figure, for its source or its time. */
export function ChartNote({ children }: { children: ReactNode }) {
  return (
    <Paragraph textSize="7" textColor="grey" mt="2">
      {children}
    </Paragraph>
  );
}
