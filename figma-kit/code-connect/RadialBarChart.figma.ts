// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-119657
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/RadialBarChart.tsx
// component=RadialBarChart
// From specs/RadialBarChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const hasBackground = instance.getBoolean('hasBackground');
const showLabels = instance.getBoolean('showLabels');

export default {
  example: code(
    jsx('RadialBarChart', {
      label,
      showLabel,
      data: raw('data'),
      max: 100,
      unit: '%',
      hasLegend,
      height: 260,
      hasBackground: !hasBackground && raw('false'),
      showLabels,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'RadialBarChart')],
  id: 'Charts/RadialBarChart',
  metadata: { nestable: true },
};
