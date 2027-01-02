// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=42-21223
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/components/HoverCard.tsx
// component=HoverCard
// From specs/HoverCard.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;
const open = instance.getBoolean('open');

export default {
  example: code(
    jsx(
      'HoverCard',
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
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'HoverCard')],
  id: 'Components/HoverCard',
  metadata: { nestable: true },
};
