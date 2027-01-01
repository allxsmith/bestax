// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-57636
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Skeleton.tsx
// component=Skeleton
// From specs/Skeleton.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx('Skeleton', {
      variant: 'lines',
      lines: instance.getEnum('lines', {
        '3': undefined,
        '1': 1,
        '2': 2,
        '4': 4,
        '5': 5,
        '6': 6,
      }),
    })
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Skeleton')],
  id: 'Elements/Skeleton/Lines',
  metadata: { nestable: true },
};
