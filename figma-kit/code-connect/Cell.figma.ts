// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=35-22480
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/grid/Cell.tsx
// component=Cell
// From specs/Cell.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, slot } from './jsx';

const instance = figma.selectedInstance;

export default {
  example: code(
    jsx(
      'Cell',
      {
        rowSpan: instance.getEnum('rowSpan', {
          '1': undefined,
          '2': 2,
          '3': 3,
        }),
        colSpan: instance.getEnum('colSpan', {
          '1': undefined,
          '2': 2,
          '3': 3,
          '4': 4,
        }),
      },
      [slot(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Cell')],
  id: 'Grid/Cell',
  metadata: { nestable: true },
};
