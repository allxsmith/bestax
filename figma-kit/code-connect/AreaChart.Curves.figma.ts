// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-148088
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/AreaChart.tsx
// component=AreaChart
// From specs/AreaChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('AreaChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'month',
      series: raw('series'),
      hasLegend,
      height: 260,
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
  imports: [...from('@allxsmith/bestax-charts', 'AreaChart')],
  id: 'Charts/AreaChart/Curves',
  metadata: { nestable: true },
};
