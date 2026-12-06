import { useId } from 'react';
import { LabelList } from 'recharts';
import { BarValueLabel } from './barLabels';
import { tickStyle } from './cartesian';
import { chartTokens } from './colors';
import type { ChartFormat } from './format';

/**
 * How a line or an area's edge runs from one point to the next: straight
 * (`linear`), as a smooth curve that keeps to the points' rises and falls
 * (`monotone`) or one that bends through them freely (`natural`), as steps
 * that change at each point (`step`), before it (`stepBefore`) or after it
 * (`stepAfter`), or as an S-shaped `bump` between each pair.
 */
export type ChartCurveType =
  | 'linear'
  | 'monotone'
  | 'natural'
  | 'step'
  | 'stepBefore'
  | 'stepAfter'
  | 'bump';

/**
 * The dot drawn on each point of a line in `color`, ringed in the page's
 * background, and solid even on a dashed line.
 */
export const pointDot = (color: string) => ({
  r: 3,
  fill: color,
  stroke: chartTokens.stroke,
  strokeWidth: 1,
  strokeDasharray: 'none',
});

/** The larger dot drawn on the point under the pointer or keyboard focus. */
export const activePointDot = (color: string) => ({
  ...pointDot(color),
  r: 5,
  strokeWidth: 2,
});

/**
 * The values of the series `name` written beside its points: above them, or
 * to their right when the chart runs vertically. A label is drawn only where
 * it fits the step between its point and the next along the category axis,
 * `axis`, as a lone bar's fits its band, so the labels of neighboring points
 * don't run together on a narrow chart. On a number axis every label is
 * drawn.
 */
export const pointLabels = (
  name: string,
  orientation: 'horizontal' | 'vertical',
  format: ChartFormat,
  axis: { axisId: string | number; numberAxis: boolean }
) => (
  <LabelList
    dataKey={name}
    position={orientation === 'vertical' ? 'right' : 'top'}
    formatter={format}
    content={
      <BarValueLabel
        fit={{
          format,
          ...axis,
          slots: 1,
          vertical: orientation === 'vertical',
          inside: false,
        }}
      />
    }
    {...tickStyle}
  />
);

/**
 * An id prefix for the `<defs>` one chart draws, unique on the page and safe
 * in a `url(#…)` reference: React's id with its punctuation left out.
 */
export function useDefsId(name: string) {
  return `bestax-${name}-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
}
