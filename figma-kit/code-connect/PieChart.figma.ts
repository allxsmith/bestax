// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-118154
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/PieChart.tsx
// component=PieChart
// From specs/PieChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const isDonut = instance.getBoolean('isDonut');
const labels = instance.getEnum('labels', {
  none: 'none',
  outside: 'outside',
  inside: 'inside',
});

export default {
  example: code(
    jsx('PieChart', {
      label,
      showLabel,
      data: raw('data'),
      hasLegend,
      height: 260,
      isDonut,
      showLabels: labels !== 'none',
      labelsPosition: instance.getEnum('labels', {
        none: undefined,
        outside: undefined,
        inside: 'inside',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'PieChart')],
  id: 'Charts/PieChart',
  metadata: { nestable: true },
};
