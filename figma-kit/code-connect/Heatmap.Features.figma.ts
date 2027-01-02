// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-152584
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Heatmap.tsx
// component=Heatmap
// From specs/Heatmap.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const hasLegend = instance.getBoolean('hasLegend');
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  highColor: 'highColor',
  withoutAxes: 'withoutAxes',
  noData: 'noData',
  axisLabels: 'axisLabels',
});

export default {
  example: code(
    jsx('Heatmap', {
      hasLegend: !hasLegend && raw('false'),
      label,
      showLabel,
      data: raw('data'),
      dataKey: raw("{ x: 'Hour', y: 'Day', value: 'value' }"),
      valueLabel: 'Visits',
      height: 260,
      xAxisLabel: feature === 'axisLabels' && 'Hour',
      yAxisLabel: feature === 'axisLabels' && 'Day',
      xCategories:
        feature === 'noData' && raw("['8', '10', '12', '14', '16', '18']"),
      hasXAxis: feature === 'withoutAxes' && raw('false'),
      hasYAxis: feature === 'withoutAxes' && raw('false'),
      highColor: feature === 'highColor' && 'success',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Heatmap')],
  id: 'Charts/Heatmap/Features',
  metadata: { nestable: true },
};
