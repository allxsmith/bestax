// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=26-3702
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/FloatButtons.tsx
// component=FloatButtons
// From specs/FloatButtons.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const showLabels = instance.getBoolean('showLabels');

export default {
  example: code(
    jsx(
      'FloatButtons',
      {
        position: instance.getEnum('position', {
          'bottom-right': undefined,
          'bottom-left': 'bottom-left',
          'top-right': 'top-right',
          'top-left': 'top-left',
        }),
        showLabels,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'FloatButtons')],
  id: 'Components/FloatButtons',
  metadata: { nestable: true },
};
