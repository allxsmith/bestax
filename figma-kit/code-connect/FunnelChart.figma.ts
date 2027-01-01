// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-79644
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/FunnelChart.tsx
// component=FunnelChart
// From specs/FunnelChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const isReversed = instance.getBoolean('isReversed');

export default {
  example: code(
    jsx('FunnelChart', {
      label,
      showLabel,
      data: raw('data'),
      hasLegend,
      height: 260,
      labelsPosition: instance.getEnum('labelsPosition', {
        inside: undefined,
        right: 'right',
        left: 'left',
      }),
      isReversed,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'FunnelChart')],
  id: 'Charts/FunnelChart',
  metadata: { nestable: true },
};
