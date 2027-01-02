// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-52512
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Emphasis.tsx
// component=Emphasis
// From specs/Emphasis.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Emphasis',
      {
        textSize: instance.getEnum('textSize', {
          default: undefined,
          '1': '1',
          '2': '2',
          '3': '3',
          '4': '4',
          '5': '5',
          '6': '6',
          '7': '7',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Emphasis')],
  id: 'Elements/Emphasis',
  metadata: { nestable: true },
};
