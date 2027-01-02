// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=28-95703
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Stats.tsx
// component=Stats
// From specs/Stats.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Stats',
      {
        minCol: instance.getEnum('minCol', {
          default: undefined,
          '12': 12,
          '16': 16,
        }),
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Stats')],
  id: 'Elements/Stats',
  metadata: { nestable: true },
};
