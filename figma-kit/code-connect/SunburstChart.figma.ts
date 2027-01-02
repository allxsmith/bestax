// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-136732
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/SunburstChart.tsx
// component=SunburstChart
// From specs/SunburstChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const showLabels = instance.getBoolean('showLabels');

export default {
  example: code(
    jsx('SunburstChart', {
      label,
      showLabel,
      data: raw('data'),
      height: 320,
      showLabels: !showLabels && raw('false'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'SunburstChart')],
  id: 'Charts/SunburstChart',
  metadata: { nestable: true },
};
