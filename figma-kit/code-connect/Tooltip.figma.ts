// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-122654
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Tooltip.tsx
// component=Tooltip
// From specs/Tooltip.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const label = instance.getString('label');
const multiline = instance.getBoolean('multiline');
const dashed = instance.getBoolean('dashed');

export default {
  example: code(
    jsx(
      'Tooltip',
      {
        label,
        position: instance.getEnum('position', {
          top: undefined,
          bottom: 'bottom',
          left: 'left',
          right: 'right',
        }),
        multiline,
        dashed,
      },
      [slot(instance, 'trigger')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Tooltip')],
  id: 'Components/Tooltip',
  metadata: { nestable: true },
};
