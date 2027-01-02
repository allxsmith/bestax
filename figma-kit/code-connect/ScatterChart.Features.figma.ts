// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-54937
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ScatterChart.tsx
// component=ScatterChart
// From specs/ScatterChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  zAxis: 'zAxis',
  referenceLines: 'referenceLines',
  axisLabels: 'axisLabels',
});
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('ScatterChart', {
      label,
      showLabel,
      dataKey:
        feature === 'zAxis'
          ? raw("{ x: 'Price', y: 'Rating', z: 'Sold' }")
          : raw("{ x: 'Hours', y: 'Score' }"),
      nameKey: feature === 'zAxis' ? 'product' : 'who',
      series: raw('series'),
      hasLegend,
      height: 260,
      xAxisLabel: feature === 'axisLabels' && 'Hours',
      yAxisLabel: feature === 'axisLabels' && 'Score',
      referenceLines: feature === 'referenceLines' && raw('referenceLines'),
      pointSizeRange: feature === 'zAxis' && raw('[80, 1200]'),
      xValueFormatter: feature === 'zAxis' && raw('xValueFormatter'),
      yAxisProps: feature === 'zAxis' && raw('{ domain: [3, 5] }'),
      scatterProps: feature === 'zAxis' && raw('{ fillOpacity: 0.7 }'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'ScatterChart')],
  id: 'Charts/ScatterChart/Features',
  metadata: { nestable: true },
};
