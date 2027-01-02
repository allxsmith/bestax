// url=https://www.figma.com/design/w9WgSihXDswUZUL4UXjxWC/bestax?node-id=21-58016
// source=https://github.com/allxsmith/bestax/blob/main/bulma-ui/src/elements/Table.tsx
// component=Table.Td
// From specs/Table.tsx by code-connect.mjs: change that, not this.
// In Figma only: isNarrow, isBordered, isSelected
import figma from 'figma';
import { code, from, jsx } from './jsx';

const instance = figma.selectedInstance;
const children = instance.getString('children');
const kind = instance.getEnum('kind', { td: 'td', th: 'th' });

export default {
  example: code(
    kind === 'td'
      ? jsx(
          'Table.Td',
          {
            isAligned: instance.getEnum('isAligned', {
              left: undefined,
              centered: 'centered',
              right: 'right',
            }),
          },
          [children]
        )
      : jsx(
          'Table.Th',
          {
            isAligned: instance.getEnum('isAligned', {
              left: undefined,
              centered: 'centered',
              right: 'right',
            }),
          },
          [children]
        )
  ),
  imports: [...from('@allxsmith/bestax-bulma', 'Table')],
  id: 'Elements/Table/Cell',
  metadata: { nestable: true },
};
