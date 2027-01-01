// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-154933
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ChoroplethChart.tsx
// component=ChoroplethChart
// From specs/ChoroplethChart.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const hasLegend = instance.getBoolean('hasLegend');
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const colorScale = instance.getEnum('colorScale', {
  sequential: 'sequential',
  diverging: 'diverging',
});

export default {
  example: code(
    jsx('ChoroplethChart', {
      hasLegend: !hasLegend && raw('false'),
      label,
      showLabel,
      shapes: raw('shapes'),
      data: raw('data'),
      dataKey: raw("{ region: 'state', value: 'value' }"),
      shapeKey: raw("{ name: 'properties.name' }"),
      projection: 'albersUsa',
      regionLabel: 'State',
      valueLabel: colorScale === 'sequential' ? 'Sign-ups' : 'Change',
      height: 260,
      colorScale: instance.getEnum('colorScale', {
        sequential: undefined,
        diverging: 'diverging',
      }),
      domain: colorScale !== 'sequential' && raw('[-30, 30]'),
      unit: colorScale !== 'sequential' && '%',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'ChoroplethChart')],
  id: 'Charts/ChoroplethChart',
  metadata: { nestable: true },
};
