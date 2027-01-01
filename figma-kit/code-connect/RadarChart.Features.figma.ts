// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-65223
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/RadarChart.tsx
// component=RadarChart
// From specs/RadarChart.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, isOneOf, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const hasLegend = instance.getBoolean('hasLegend');
const feature = instance.getEnum('feature', {
  fillOpacity: 'fillOpacity',
  strokeDasharray: 'strokeDasharray',
  hasRadiusAxis: 'hasRadiusAxis',
  showLabels: 'showLabels',
});

export default {
  example: code(
    jsx('RadarChart', {
      label,
      showLabel,
      data: raw('data'),
      dataKey: 'skill',
      series: instance.getEnum('feature', {
        fillOpacity: raw('series'),
        strokeDasharray: raw('series'),
        hasRadiusAxis: raw('series'),
        showLabels: raw("[{ name: 'ana', label: 'Web team' }]"),
      }),
      hasLegend,
      height: 260,
      showLabels: feature === 'showLabels',
      hasRadiusAxis: feature === 'hasRadiusAxis',
      fillOpacity: isOneOf(feature, 'fillOpacity', 'strokeDasharray') && 0,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'RadarChart')],
  id: 'Charts/RadarChart/Features',
  metadata: { nestable: true },
};
