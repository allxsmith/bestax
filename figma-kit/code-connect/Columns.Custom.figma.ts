// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=36-74741
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/columns/Columns.tsx
// component=Columns
// From specs/Columns.tsx by code-connect.mjs: change that, not this.
import figma from 'figma';
import { code, from, jsx, parts } from './jsx';

const instance = figma.selectedInstance;
const isMultiline = instance.getBoolean('isMultiline');
const isCentered = instance.getBoolean('isCentered');
const isVCentered = instance.getBoolean('isVCentered');

export default {
  example: code(
    jsx(
      'Columns',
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
        isMultiline,
        isCentered,
        isVCentered,
      },
      [parts(instance, 'children')]
    )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Columns')],
  id: 'Columns/Columns/Custom',
  metadata: { nestable: true },
};
