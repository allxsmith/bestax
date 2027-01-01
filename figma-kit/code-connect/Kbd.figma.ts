// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=27-53371
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Kbd.tsx
// component=Kbd
// From specs/Kbd.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Kbd',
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
  imports: [...from('@allxsmith/bestax-bulma', 'Kbd')],
  id: 'Elements/Kbd',
  metadata: { nestable: true },
};
