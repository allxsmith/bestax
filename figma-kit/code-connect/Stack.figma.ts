// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-16054
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/layout/Stack.tsx
// component=Stack
// From specs/Stack.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Stack',
      {
        gap: instance.getEnum('gap', {
          default: undefined,
          '0': '0',
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
          '8': '8',
        }),
        alignItems: instance.getEnum('alignItems', {
          stretch: undefined,
          'flex-start': 'flex-start',
          center: 'center',
          'flex-end': 'flex-end',
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Stack')],
  id: 'Layout/Stack',
  metadata: { nestable: true },
};
