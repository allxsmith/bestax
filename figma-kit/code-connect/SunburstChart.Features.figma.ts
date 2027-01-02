// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-136815
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/SunburstChart.tsx
// component=SunburstChart
// From specs/SunburstChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  innerRadius: 'innerRadius',
  halfCircle: 'halfCircle',
  threeLevels: 'threeLevels',
});

export default {
  example: code(
    jsx('SunburstChart', {
      label,
      showLabel,
      data: raw('data'),
      height: 320,
      startAngle: feature === 'halfCircle' && 180,
      endAngle: feature === 'halfCircle' && 0,
      innerRadius: feature === 'innerRadius' && 0,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'SunburstChart')],
  id: 'Charts/SunburstChart/Features',
  metadata: { nestable: true },
};
