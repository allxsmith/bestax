// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=25-11986
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/LineChart.tsx
// component=LineChart
// From specs/LineChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const feature = instance.getEnum('feature', {
  bands: 'bands',
  strokeDasharray: 'strokeDasharray',
  referenceLines: 'referenceLines',
  showLabels: 'showLabels',
  hasRightYAxis: 'hasRightYAxis',
  noAxes: 'noAxes',
});

export default {
  example: code(
    jsx('LineChart', {
      label,
      showLabel,
      data: instance.getEnum('feature', {
        bands: raw('data'),
        strokeDasharray: raw('data'),
        referenceLines: raw('data'),
        showLabels: raw('data'),
        hasRightYAxis: raw('data'),
        noAxes: raw('data'),
      }),
      dataKey: 'month',
      series: instance.getEnum('feature', {
        bands: raw('series'),
        strokeDasharray: raw('series'),
        referenceLines: raw('series'),
        showLabels: raw("[{ name: 'desktop', label: 'Desktop' }]"),
        hasRightYAxis: raw('series'),
        noAxes: raw("[{ name: 'desktop', label: 'Desktop' }]"),
      }),
      hasLegend,
      height: 260,
      hasXAxis: feature === 'noAxes' && raw('false'),
      hasYAxis: feature === 'noAxes' && raw('false'),
      grid: feature === 'noAxes' && 'none',
      hasDots: feature === 'noAxes' && raw('false'),
      hasRightYAxis: feature === 'hasRightYAxis',
      rightUnit: feature === 'hasRightYAxis' && '%',
      showLabels: feature === 'showLabels',
      yAxisProps: feature === 'showLabels' && raw('{ domain: [0, 4000] }'),
      xAxisProps:
        feature === 'showLabels' && raw('{ padding: { left: 20, right: 20 } }'),
      referenceLines: feature === 'referenceLines' && raw('referenceLines'),
      bands: feature === 'bands' && raw('bands'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'LineChart')],
  id: 'Charts/LineChart/Features',
  metadata: { nestable: true },
};
