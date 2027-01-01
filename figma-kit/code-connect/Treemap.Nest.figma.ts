// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-52174
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Treemap.tsx
// component=Treemap
// From specs/Treemap.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');

export default {
  example: code(
    jsx('Treemap', {
      label,
      showLabel,
      data: raw('data'),
      height: 260,
      type: 'nest',
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Treemap')],
  id: 'Charts/Treemap/Nest',
  metadata: { nestable: true },
};
