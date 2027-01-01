// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=46-52249
// source=https://github.com/allxsmith/bestax/blob/main/bestax-charts/src/charts/Treemap.tsx
// component=Treemap
// From specs/Treemap.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, raw } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const showLabel = instance.getBoolean('showLabel');
const feature = instance.getEnum('feature', {
  withoutLabels: 'withoutLabels',
  tileAspectRatio: 'tileAspectRatio',
});

export default {
  example: code(
    jsx('Treemap', {
      label,
      showLabel,
      data: raw('data'),
      height: 260,
      tileAspectRatio: feature !== 'withoutLabels' && 1,
      showLabels: feature === 'withoutLabels' && raw('false'),
    })
  ),
  imports: [...from('@allxsmith/bestax-charts', 'Treemap')],
  id: 'Charts/Treemap/Features',
  metadata: { nestable: true },
};
