// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-123719
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ComposedChart.tsx
// component=ComposedChart
// From specs/ComposedChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  hasRightYAxis: 'hasRightYAxis',
  stackId: 'stackId',
  strokeDasharray: 'strokeDasharray',
  lineOverArea: 'lineOverArea',
});
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('ComposedChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: instance.getEnum('feature', {
        hasRightYAxis: raw('series'),
        stackId: raw('series'),
        strokeDasharray: raw('series'),
        lineOverArea: raw('series'),
      }),
      hasLegend,
      height: 260,
      hasDots: !isOneOf(feature, 'hasRightYAxis', 'stackId') && raw('false'),
      hasRightYAxis: feature === 'hasRightYAxis',
      rightUnit: feature === 'hasRightYAxis' && '%',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'ComposedChart')],
  id: 'Charts/ComposedChart/Features',
  metadata: { nestable: true },
};
