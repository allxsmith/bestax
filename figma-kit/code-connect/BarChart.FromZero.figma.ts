// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-50769
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/BarChart.tsx
// component=BarChart
// From specs/BarChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const type = instance.getEnum('type', {
  waterfall: 'waterfall',
  diverging: 'diverging',
  'diverging-percent': 'diverging-percent',
});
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
      data: instance.getEnum('type', {
        waterfall: raw('data'),
        diverging: raw('data'),
        'diverging-percent': raw('data'),
      }),
      dataKey: instance.getEnum('type', {
        waterfall: 'item',
        diverging: 'topic',
        'diverging-percent': 'team',
      }),
      series:
        type === 'waterfall'
          ? raw("[{ name: 'amount', label: 'Amount', color: 'info' }]")
          : raw('series'),
      hasLegend,
      height: 260,
      unit: type === 'diverging' && '%',
      type: instance.getEnum('type', {
        waterfall: 'waterfall',
        diverging: 'diverging',
        'diverging-percent': 'diverging-percent',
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
  id: 'Charts/BarChart/FromZero',
  metadata: { nestable: true },
};
