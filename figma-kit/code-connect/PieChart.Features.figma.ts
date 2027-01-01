// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-118354
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/PieChart.tsx
// component=PieChart
// From specs/PieChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const feature = instance.getEnum('feature', {
  thickness: 'thickness',
  paddingAngle: 'paddingAngle',
  percent: 'percent',
  halfPie: 'halfPie',
  halfDonut: 'halfDonut',
});

export default {
  example: code(
    jsx('PieChart', {
      label,
      showLabel,
      data: raw('data'),
      hasLegend,
      height: 260,
      startAngle: isOneOf(feature, 'halfPie', 'halfDonut') && 180,
      endAngle: isOneOf(feature, 'halfPie', 'halfDonut') && 0,
      showLabels: feature === 'percent',
      labelsType: instance.getEnum('feature', {
        thickness: undefined,
        paddingAngle: undefined,
        percent: 'percent',
        halfPie: undefined,
        halfDonut: undefined,
      }),
      labelsPosition: feature === 'percent' && 'inside',
      isDonut: !isOneOf(feature, 'percent', 'halfPie'),
      paddingAngle: feature === 'paddingAngle' && 4,
      strokeWidth: feature === 'paddingAngle' && 0,
      thickness: feature === 'thickness' && 16,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'PieChart')],
  id: 'Charts/PieChart/Features',
  metadata: { nestable: true },
};
