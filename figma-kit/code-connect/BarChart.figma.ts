// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-50352
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/BarChart.tsx
// component=BarChart
// From specs/BarChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const orientation = instance.getEnum('orientation', {
  horizontal: 'horizontal',
  vertical: 'vertical',
});

export default {
  example: code(
    jsx('BarChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: raw('series'),
      hasLegend,
      height: 260,
      type: instance.getEnum('type', {
        default: undefined,
        stacked: 'stacked',
        percent: 'percent',
      }),
      orientation: instance.getEnum('orientation', {
        horizontal: undefined,
        vertical: 'vertical',
      }),
      grid: instance.getEnum('orientation', {
        horizontal: undefined,
        vertical: 'vertical',
      }),
      yAxisProps: orientation !== 'horizontal' && raw('{ interval: 0 }'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'BarChart')],
  id: 'Charts/BarChart',
  metadata: { nestable: true },
};
