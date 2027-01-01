// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=25-11641
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/LineChart.tsx
// component=LineChart
// From specs/LineChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const curveType = instance.getEnum('curveType', {
  linear: 'linear',
  monotone: 'monotone',
  natural: 'natural',
  step: 'step',
  stepBefore: 'stepBefore',
  stepAfter: 'stepAfter',
  bump: 'bump',
});
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('LineChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: curveType === 'bump' ? 'round' : 'month',
      series: raw('series'),
      hasLegend,
      height: 260,
      yAxisProps: curveType === 'bump' && raw('yAxisProps'),
      curveType: instance.getEnum('curveType', {
        linear: 'linear',
        monotone: undefined,
        natural: 'natural',
        step: 'step',
        stepBefore: 'stepBefore',
        stepAfter: 'stepAfter',
        bump: 'bump',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'LineChart')],
  id: 'Charts/LineChart/Curves',
  metadata: { nestable: true },
};
