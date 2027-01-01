// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=23-2530
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Link.tsx
// component=Link
// From specs/Link.tsx by code-connect.mjs: change that, not this.
// In Figma only: state
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');

export default {
  example: code(
    jsx(
      'Link',
      {
        href: '#',
        textTransform: instance.getEnum('textTransform', {
          default: undefined,
          underlined: 'underlined',
        }),
      },
      [children]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Link')],
  id: 'Elements/Link',
  metadata: { nestable: true },
};
