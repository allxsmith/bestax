import React, { forwardRef, useId } from 'react';
import {
  classNames,
  useBulmaClasses,
  usePrefixedClassNames,
  type BulmaClassesProps,
} from '@allxsmith/bestax-bulma';
import { ChartLegend, type ChartLegendItem } from './ChartLegend';
import { ChartTable, type ChartTableData } from './ChartTable';
import { useControlled } from './useControlled';
import type { ChartLegendProps, ChartSize } from '../types';

/** A legend for the frame to draw, and the state it toggles. */
export interface ChartFrameLegend {
  items: ChartLegendItem[];
  hidden: string[];
  onToggle: (name: string) => void;
  position: 'top' | 'bottom';
}

export interface ChartFrameProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'color'>, BulmaClassesProps {
  className?: string | undefined;
  label: string;
  description?: string | undefined;
  showLabel?: boolean | undefined;
  showTable?: boolean | undefined;
  /** The chart's data as a table, for screen readers and `showTable`. */
  table: ChartTableData;
  /** The legend, or nothing for none. */
  legend?: ChartFrameLegend | null | undefined;
  /** The Recharts chart. */
  children: React.ReactNode;
}

/**
 * The `<figure>` every chart renders: its name as the caption (visually
 * hidden unless `showLabel`), its description, the legend, the Recharts chart
 * and the data table. The chart's helper props and other attributes land
 * here.
 */
export const ChartFrame = forwardRef<HTMLElement, ChartFrameProps>(
  (
    {
      className,
      label,
      description,
      showLabel = false,
      showTable = false,
      table,
      legend,
      children,
      ...props
    },
    ref
  ) => {
    const { bulmaHelperClasses, bulmaHelperStyles, rest } =
      useBulmaClasses(props);
    const descriptionId = useId();
    const rootClass = usePrefixedClassNames('chart');
    const captionClass = usePrefixedClassNames('chart-label', {
      'is-sr-only': !showLabel,
      'has-text-weight-semibold': showLabel,
      'mb-2': showLabel,
    });
    const descriptionClass = usePrefixedClassNames(
      'chart-description',
      'is-sr-only'
    );
    const plotClass = usePrefixedClassNames('chart-plot');
    const { style, ...attributes } = rest;
    const legendNode = legend ? (
      <ChartLegend
        items={legend.items}
        hidden={legend.hidden}
        onToggle={legend.onToggle}
      />
    ) : null;
    return (
      <figure
        ref={ref}
        className={classNames(rootClass, bulmaHelperClasses, className)}
        style={bulmaHelperStyles ? { ...bulmaHelperStyles, ...style } : style}
        aria-describedby={description ? descriptionId : undefined}
        {...attributes}
      >
        <figcaption className={captionClass}>{label}</figcaption>
        {description ? (
          <p id={descriptionId} className={descriptionClass}>
            {description}
          </p>
        ) : null}
        {legend?.position === 'top' ? legendNode : null}
        <div className={plotClass}>{children}</div>
        {legend?.position === 'bottom' ? legendNode : null}
        <ChartTable
          caption={label}
          columns={table.columns}
          rows={table.rows}
          visible={showTable}
        />
      </figure>
    );
  }
);
ChartFrame.displayName = 'ChartFrame';

/**
 * The hidden-series state behind a chart's legend: `hiddenSeries` when the
 * caller holds it, otherwise the chart's own, starting from
 * `defaultHiddenSeries`.
 */
export function useHiddenSeries({
  hiddenSeries,
  defaultHiddenSeries,
  onHiddenSeriesChange,
}: Pick<
  ChartLegendProps,
  'hiddenSeries' | 'defaultHiddenSeries' | 'onHiddenSeriesChange'
>) {
  const [hidden, setHidden] = useControlled(
    hiddenSeries,
    defaultHiddenSeries ?? []
  );
  const toggle = (name: string) => {
    const next = hidden.includes(name)
      ? hidden.filter(item => item !== name)
      : [...hidden, name];
    setHidden(next);
    onHiddenSeriesChange?.(next);
  };
  return [hidden, toggle] as const;
}

/**
 * Recharts' sizing props for a chart's `width` and `height`. A CSS length
 * makes the chart follow its container (Recharts' `responsive`), measured in
 * the browser; numbers draw a fixed size at once, on the server too.
 */
export const chartSize = (
  width: ChartSize = '100%',
  height: ChartSize = 300
) => ({
  width,
  height,
  responsive: typeof width === 'string' || typeof height === 'string',
});
