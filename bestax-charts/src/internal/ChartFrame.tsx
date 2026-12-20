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

/**
 * A legend for the frame to draw: the series' entries and the state they
 * toggle, or a legend the chart draws itself, such as a color scale.
 */
export type ChartFrameLegend =
  | {
      items: ChartLegendItem[];
      hidden: string[];
      onToggle: (name: string) => void;
      position: 'top' | 'bottom';
    }
  | { content: React.ReactNode; position: 'top' | 'bottom' };

export interface ChartFrameProps
  extends
    Omit<React.HTMLAttributes<HTMLElement>, 'color' | 'children'>,
    BulmaClassesProps {
  className?: string | undefined;
  label: string;
  description?: string | undefined;
  showLabel?: boolean | undefined;
  showTable?: boolean | undefined;
  /** The chart's data as a table, for screen readers and `showTable`. */
  table: ChartTableData;
  /** The legend, or nothing for none. */
  legend?: ChartFrameLegend | null | undefined;
  /**
   * Attributes for the element around the drawing, such as the handlers of a
   * keyboard layer the chart keeps itself, which the drawing's events reach.
   */
  plotProps?: React.HTMLAttributes<HTMLDivElement> | undefined;
  /**
   * Draws the Recharts chart, spreading the attributes it's given onto the
   * Recharts root chart, which passes them to its `<svg>`.
   */
  children: (surface: ChartSurfaceProps) => React.ReactNode;
}

/**
 * The attributes a chart's `<svg>` takes from its frame: named and described
 * by the figure's own caption and description. Not Recharts' `title` and
 * `desc`, which would write the name into a `<title>` the browser shows as a
 * tooltip over the whole drawing, on top of the chart's own.
 */
export interface ChartSurfaceProps {
  'aria-labelledby': string;
  'aria-describedby': string | undefined;
}

/**
 * The `<figure>` every chart renders: its name as the caption (visually
 * hidden unless `showLabel`), its description, the legend, the Recharts chart
 * and the data table. The chart's helper props and other attributes land
 * here. Its children are a function, so the chart's `<svg>` can be named by
 * the same caption.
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
      plotProps,
      children,
      ...props
    },
    ref
  ) => {
    const { bulmaHelperClasses, rest } = useBulmaClasses(props);
    const labelId = useId();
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
    const legendNode = !legend ? null : 'content' in legend ? (
      legend.content
    ) : (
      <ChartLegend
        items={legend.items}
        hidden={legend.hidden}
        onToggle={legend.onToggle}
      />
    );
    return (
      <figure
        ref={ref}
        className={classNames(rootClass, bulmaHelperClasses, className)}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        {...rest}
      >
        <figcaption id={labelId} className={captionClass}>
          {label}
        </figcaption>
        {description ? (
          <p id={descriptionId} className={descriptionClass}>
            {description}
          </p>
        ) : null}
        {legend?.position === 'top' ? legendNode : null}
        <div {...plotProps} className={plotClass}>
          {children({
            'aria-labelledby': labelId,
            'aria-describedby': description ? descriptionId : undefined,
          })}
        </div>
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
 * Recharts' sizing props for a chart's `width` and `height`. A percentage
 * makes the chart follow its container (Recharts' `responsive`), and pixels
 * draw it at a fixed size.
 */
export const chartSize = (
  width: ChartSize = '100%',
  height: ChartSize = 300
) => ({
  width,
  height,
  responsive: typeof width === 'string' || typeof height === 'string',
});
