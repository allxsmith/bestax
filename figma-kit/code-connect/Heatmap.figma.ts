// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-152047
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Heatmap.tsx
// component=Heatmap
// From specs/Heatmap.tsx by code-connect.mjs: change that, not this.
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
const showLabels = instance.getBoolean('showLabels');

export default {
  example: code(
    jsx('Heatmap', {
      hasLegend: !hasLegend && raw('false'),
      label,
      showLabel,
      data: raw('data'),
      dataKey:
        colorScale === 'sequential'
          ? raw("{ x: 'Hour', y: 'Day', value: 'value' }")
          : raw("{ x: 'With', y: 'Asset', value: 'r' }"),
      colorScale: instance.getEnum('colorScale', {
        sequential: undefined,
        diverging: 'diverging',
      }),
      domain: colorScale !== 'sequential' && raw('[-1, 1]'),
      valueLabel: colorScale === 'sequential' ? 'Visits' : 'Correlation',
      height: 260,
      showLabels,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Heatmap')],
  id: 'Charts/Heatmap',
  metadata: { nestable: true },
};
