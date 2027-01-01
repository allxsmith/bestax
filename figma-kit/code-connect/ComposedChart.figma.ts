// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-123462
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ComposedChart.tsx
// component=ComposedChart
// From specs/ComposedChart.tsx by code-connect.mjs: change that, not this.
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
    jsx('ComposedChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: raw('series'),
      hasLegend,
      height: 260,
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
  imports: [...from('@allxsmith/bestax-charts', 'ComposedChart')],
  id: 'Charts/ComposedChart',
  metadata: { nestable: true },
};
