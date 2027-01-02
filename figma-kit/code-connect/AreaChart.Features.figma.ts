// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-148381
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/AreaChart.tsx
// component=AreaChart
// From specs/AreaChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  hasDots: 'hasDots',
  hasGradient: 'hasGradient',
  bands: 'bands',
  referenceLines: 'referenceLines',
  showLabels: 'showLabels',
  noAxes: 'noAxes',
});
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('AreaChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: instance.getEnum('feature', {
        hasDots: raw('series'),
        hasGradient: raw('series'),
        bands: raw("[{ name: 'day', label: 'Daily high', color: 'warning' }]"),
        referenceLines: raw('series'),
        showLabels: raw("[{ name: 'search', label: 'Search' }]"),
        noAxes: raw("[{ name: 'search', label: 'Search' }]"),
      }),
      hasLegend,
      height: 260,
      hasXAxis: feature === 'noAxes' && raw('false'),
      hasYAxis: feature === 'noAxes' && raw('false'),
      grid: feature === 'noAxes' && 'none',
      showLabels: feature === 'showLabels',
      yAxisProps: feature === 'showLabels' && raw('{ domain: [0, 2800] }'),
      xAxisProps:
        feature === 'showLabels' && raw('{ padding: { left: 20, right: 20 } }'),
      referenceLines: feature === 'referenceLines' && raw('referenceLines'),
      unit: feature === 'bands' && '°',
      bands: feature === 'bands' && raw('bands'),
      hasGradient: feature === 'hasGradient' && raw('false'),
      hasDots: feature === 'hasDots',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'AreaChart')],
  id: 'Charts/AreaChart/Features',
  metadata: { nestable: true },
};
