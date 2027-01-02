// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-135839
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Sankey.tsx
// component=Sankey
// From specs/Sankey.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const showLabels = instance.getBoolean('showLabels');

export default {
  example: code(
    jsx('Sankey', {
      label,
      showLabel,
      data: raw('data'),
      unit: ' TWh',
      height: 260,
      showLabels: !showLabels && raw('false'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Sankey')],
  id: 'Charts/Sankey',
  metadata: { nestable: true },
};
