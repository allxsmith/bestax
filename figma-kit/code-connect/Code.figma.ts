// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-52817
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Code.tsx
// component=Code
// From specs/Code.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Code',
      {
        textSize: instance.getEnum('textSize', {
          default: undefined,
          '7': '7',
          '6': '6',
          '5': '5',
          '4': '4',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Code')],
  id: 'Elements/Code',
  metadata: { nestable: true },
};
