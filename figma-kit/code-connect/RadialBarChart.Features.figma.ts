// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=45-119745
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/RadialBarChart.tsx
// component=RadialBarChart
// From specs/RadialBarChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const feature = instance.getEnum('feature', {
  barSize: 'barSize',
  halfCircle: 'halfCircle',
  cornerRadius: 'cornerRadius',
});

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
      radialBarProps: feature === 'cornerRadius' && raw('{ cornerRadius: 8 }'),
      startAngle: feature === 'halfCircle' && 180,
      endAngle: feature === 'halfCircle' && 0,
      barSize: feature === 'barSize' && 12,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'RadialBarChart')],
  id: 'Charts/RadialBarChart/Features',
  metadata: { nestable: true },
};
