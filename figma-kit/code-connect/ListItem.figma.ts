// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-106026
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/ListItem.tsx
// component=ListItem
// From specs/ListItem.tsx by code-connect.mjs: change that, not this.
// In Figma only: marker
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'ListItem',
      {
        textSize: instance.getEnum('textSize', {
          default: undefined,
          '7': '7',
          '5': '5',
          '4': '4',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'ListItem')],
  id: 'Elements/ListItem',
  metadata: { nestable: true },
};
