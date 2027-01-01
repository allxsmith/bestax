// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-119930
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/OrderedList.tsx
// component=OrderedList
// From specs/OrderedList.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'OrderedList',
      {
        type: instance.getEnum('type', {
          default: undefined,
          a: 'a',
          A: 'A',
          i: 'i',
          I: 'I',
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'OrderedList')],
  id: 'Elements/OrderedList',
  metadata: { nestable: true },
};
