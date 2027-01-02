// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-65048
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/RadarChart.tsx
// component=RadarChart
// From specs/RadarChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const hasDots = instance.getBoolean('hasDots');

export default {
  example: code(
    jsx('RadarChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'skill',
      series: raw('series'),
      hasLegend,
      height: 260,
      grid: instance.getEnum('grid', {
        polygon: undefined,
        circle: 'circle',
        none: 'none',
      }),
      hasDots,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'RadarChart')],
  id: 'Charts/RadarChart',
  metadata: { nestable: true },
};
