// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-51111
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/BarChart.tsx
// component=BarChart
// From specs/BarChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  singleSeries: 'singleSeries',
  showLabels: 'showLabels',
  showLabelsInside: 'showLabelsInside',
  referenceLines: 'referenceLines',
  hasRightYAxis: 'hasRightYAxis',
  noAxes: 'noAxes',
});
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('BarChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: instance.getEnum('feature', {
        singleSeries: raw("[{ name: 'online', label: 'Online' }]"),
        showLabels: raw("[{ name: 'online', label: 'Online' }]"),
        showLabelsInside: raw('series'),
        referenceLines: raw("[{ name: 'online', label: 'Online' }]"),
        hasRightYAxis: raw('series'),
        noAxes: raw("[{ name: 'online', label: 'Online' }]"),
      }),
      hasLegend,
      height: 260,
      hasXAxis: feature === 'noAxes' && raw('false'),
      hasYAxis: feature === 'noAxes' && raw('false'),
      grid: feature === 'noAxes' && 'none',
      hasRightYAxis: feature === 'hasRightYAxis',
      rightUnit: feature === 'hasRightYAxis' && '%',
      referenceLines: feature === 'referenceLines' && raw('referenceLines'),
      type: feature === 'showLabelsInside' && 'stacked',
      showLabels: isOneOf(feature, 'showLabels', 'showLabelsInside'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'BarChart')],
  id: 'Charts/BarChart/Features',
  metadata: { nestable: true },
};
