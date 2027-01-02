// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=49-155909
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/ChoroplethChart.tsx
// component=ChoroplethChart
// From specs/ChoroplethChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const hasLegend = instance.getBoolean('hasLegend');
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  equalEarth: 'equalEarth',
  mercator: 'mercator',
  highColor: 'highColor',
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
      projection: instance.getEnum('feature', {
        equalEarth: undefined,
        mercator: 'mercator',
        highColor: 'albersUsa',
      }),
      regionLabel: feature === 'highColor' ? 'State' : 'Country',
      valueLabel: feature === 'highColor' ? 'Sign-ups' : 'Online',
      height: 260,
      highColor: feature === 'highColor' && 'link',
      unit: feature !== 'highColor' && '%',
      domain: feature !== 'highColor' && raw('[0, 100]'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'ChoroplethChart')],
  id: 'Charts/ChoroplethChart/Features',
  metadata: { nestable: true },
};
