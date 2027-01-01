// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-53147
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Block.tsx
// component=Block
// From specs/Block.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Block',
      {
        mb: instance.getEnum('mb', {
          default: undefined,
          '0': '0',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Block')],
  id: 'Elements/Block',
  metadata: { nestable: true },
};
