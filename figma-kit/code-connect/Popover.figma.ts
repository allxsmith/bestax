// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-123210
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/Popover.tsx
// component=Popover
// From specs/Popover.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts, slot } from './jsx';

const instance = figma.selectedInstance;
const open = instance.getBoolean('open');

export default {
  example: code(
    jsx(
      'Popover',
      {
        trigger: slot(instance, 'trigger'),
        defaultOpen: open,
        position: instance.getEnum('position', {
          'bottom-left': undefined,
          'top-right': 'top-right',
          'top-left': 'top-left',
          'bottom-right': 'bottom-right',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Popover')],
  id: 'Components/Popover',
  metadata: { nestable: true },
};
