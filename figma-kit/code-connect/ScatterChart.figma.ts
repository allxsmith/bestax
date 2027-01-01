// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-54713
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ScatterChart.tsx
// component=ScatterChart
// From specs/ScatterChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const shape = instance.getEnum('shape', { circle: 'circle', mixed: 'mixed' });
const hasLegend = instance.getBoolean('hasLegend');

export default {
  example: code(
    jsx('ScatterChart', {
      label,
      showLabel,
      dataKey: raw("{ x: 'Hours', y: 'Score' }"),
      nameKey: 'who',
      series: raw('series'),
      hasLegend,
      height: 260,
      grid: instance.getEnum('grid', {
        both: undefined,
        horizontal: 'horizontal',
        none: 'none',
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'ScatterChart')],
  id: 'Charts/ScatterChart',
  metadata: { nestable: true },
};
