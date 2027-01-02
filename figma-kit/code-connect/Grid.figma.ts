// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=41-132336
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/grid/Grid.tsx
// component=Grid
// From specs/Grid.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const fixedCols = instance.getEnum('fixedCols', {
  auto: 'auto',
  '1': '1',
  '2': '2',
  '3': '3',
  '4': '4',
  '5': '5',
  '6': '6',
  '8': '8',
  '12': '12',
});

export default {
  example: code(
    jsx(
      'Grid',
      {
        isFixed: fixedCols !== 'auto',
        fixedCols: instance.getEnum('fixedCols', {
          auto: undefined,
          '1': 1,
          '2': 2,
          '3': 3,
          '4': 4,
          '5': 5,
          '6': 6,
          '8': 8,
          '12': 12,
        }),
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
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Grid')],
  id: 'Grid/Grid',
  metadata: { nestable: true },
};
