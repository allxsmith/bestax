// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-136034
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Sankey.tsx
// component=Sankey
// From specs/Sankey.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  nodeWidth: 'nodeWidth',
  linkCurvature: 'linkCurvature',
  linkOpacity: 'linkOpacity',
});

export default {
  example: code(
    jsx('Sankey', {
      label,
      showLabel,
      data: raw('data'),
      unit: ' TWh',
      height: 260,
      linkOpacity: feature === 'linkOpacity' && 0.8,
      linkCurvature: feature === 'linkCurvature' && 0,
      nodeWidth: feature === 'nodeWidth' && 24,
      nodePadding: feature === 'nodeWidth' && 24,
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Sankey')],
  id: 'Charts/Sankey/Features',
  metadata: { nestable: true },
};
