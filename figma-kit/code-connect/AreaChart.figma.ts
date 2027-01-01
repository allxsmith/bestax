// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-147716
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/AreaChart.tsx
// component=AreaChart
// From specs/AreaChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const type = instance.getEnum('type', {
  default: 'default',
  stacked: 'stacked',
  percent: 'percent',
  split: 'split',
});
const hasLegend = instance.getBoolean('hasLegend');
const orientation = instance.getEnum('orientation', {
  horizontal: 'horizontal',
  vertical: 'vertical',
});

export default {
  example: code(
    jsx('AreaChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series:
        type === 'split'
          ? raw("[{ name: 'net', label: 'Net' }]")
          : raw('series'),
      hasLegend,
      height: 260,
      type: instance.getEnum('type', {
        default: undefined,
        stacked: 'stacked',
        percent: 'percent',
        split: 'split',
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
  imports: [...from('@allxsmith/bestax-charts', 'AreaChart')],
  id: 'Charts/AreaChart',
  metadata: { nestable: true },
};
