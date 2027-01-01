// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-79712
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/FunnelChart.tsx
// component=FunnelChart
// From specs/FunnelChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const feature = instance.getEnum('feature', {
  withoutLabels: 'withoutLabels',
  lastShapeType: 'lastShapeType',
});

export default {
  example: code(
    jsx('FunnelChart', {
      label,
      showLabel,
      data: raw('data'),
      hasLegend,
      height: 260,
      funnelProps:
        feature !== 'withoutLabels' && raw("{ lastShapeType: 'rectangle' }"),
      showLabels: feature === 'withoutLabels' && raw('false'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'FunnelChart')],
  id: 'Charts/FunnelChart/Features',
  metadata: { nestable: true },
};
